import type { VaultItemCategory, VaultWalletCredential } from '~/types/vault';

const WALLET_CATEGORIES: VaultItemCategory[] = ['diplomas', 'certificates', 'badges', 'internships', 'workExperience'];
// The kinds of image the vault takes as a logo.
const LOGO_EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };

interface CredentialRow {
  id?: unknown;
  category?: unknown;
  format?: unknown;
  title?: unknown;
  issuer?: unknown;
  place?: unknown;
  issuedOn?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  isCurrent?: unknown;
  description?: unknown;
  skills?: unknown;
  imported?: unknown;
  logo?: { data?: unknown; mimeType?: unknown } | null;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);

function toCredential(row: CredentialRow): VaultWalletCredential | null {
  const id = text(row.id);
  const title = text(row.title);
  const issuer = text(row.issuer);
  if (!id || !title || !issuer) return null;
  const logo = row.logo && typeof row.logo.data === 'string' && typeof row.logo.mimeType === 'string' ? { data: row.logo.data, mimeType: row.logo.mimeType } : null;
  return {
    id,
    category: WALLET_CATEGORIES.find((known) => known === row.category) ?? 'other',
    format: text(row.format) ?? '',
    title,
    issuer,
    place: text(row.place),
    issuedOn: text(row.issuedOn),
    startDate: text(row.startDate),
    endDate: text(row.endDate),
    isCurrent: row.isCurrent === true,
    description: text(row.description),
    skills: Array.isArray(row.skills) ? row.skills.filter((skill): skill is string => typeof skill === 'string') : [],
    imported: row.imported === true,
    logo,
  };
}

/** The logo as a file, to keep as the logo of the item; null for a kind of image the vault does not take. */
function logoFile(logo: NonNullable<VaultWalletCredential['logo']>) {
  const extension = LOGO_EXTENSIONS[logo.mimeType];
  if (!extension) return null;
  try {
    const bytes = Uint8Array.from(atob(logo.data), (character) => character.charCodeAt(0));
    return new File([bytes], `logo.${extension}`, { type: logo.mimeType });
  } catch {
    return null;
  }
}

/**
 * "Haal bewijs uit je wallet" (demo for Npuls, iOS VaultModel.walletCredentials and importFromWallet). The Edge Function
 * vault-wallet makes up the wallet and puts the chosen credentials in the vault as verified evidence; only it may do so.
 */
export function useVaultWallet() {
  const supabase = useUntypedSupabase();
  const { url, key } = useRuntimeConfig().public.supabase;
  const vault = useVault();

  async function call(body: Record<string, unknown>, failed: string) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new VaultSaveError(VAULT_ERROR_NOT_SIGNED_IN);
    let response: Response;
    try {
      response = await fetch(`${url}/functions/v1/vault-wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(40_000),
      });
    } catch {
      throw new VaultSaveError(failed);
    }
    if (response.status === 404) throw new VaultSaveError(VAULT_WALLET_NOT_SET_UP);
    if (response.status === 403) throw new VaultSaveError(INSUFFICIENT_AAL_MESSAGE);
    if (!response.ok) throw new VaultSaveError(failed);
    return (await response.json().catch(() => null)) as Record<string, unknown> | null;
  }

  /** The credentials in this account's demo wallet. */
  async function credentials() {
    const reply = await call({ action: 'list' }, VAULT_WALLET_FAILED);
    if (!Array.isArray(reply?.credentials)) throw new VaultSaveError(VAULT_WALLET_FAILED);
    return (reply.credentials as CredentialRow[]).map(toCredential).filter((credential) => credential !== null);
  }

  /**
   * Puts the chosen credentials in the vault, verified, each with the issuer's logo when there is one, in the folder of
   * its kind when you have one and in the folder you started from. Returns the ids of the new items.
   */
  async function importCredentials(chosen: VaultWalletCredential[], folderId: string | null) {
    const reply = await call({ action: 'import', ids: chosen.map((credential) => credential.id) }, VAULT_WALLET_IMPORT_FAILED);
    const made = new Map<string, string>();
    for (const entry of Array.isArray(reply?.items) ? (reply.items as { id?: unknown; itemId?: unknown }[]) : []) {
      if (typeof entry.id === 'string' && typeof entry.itemId === 'string') made.set(entry.id, entry.itemId);
    }
    for (const credential of chosen) {
      const itemId = made.get(credential.id);
      if (!itemId) continue;
      const logo = credential.logo ? logoFile(credential.logo) : null;
      // The item is in the vault; a logo or folder that does not work must not undo that.
      if (logo) await vault.attach(itemId, logo, 'logo').catch(() => undefined);
      const folderIds = [...new Set([folderId, kindFolder(credential.category, vault.state.value.folders)?.id].filter((id): id is string => Boolean(id)))];
      if (folderIds.length) await vault.saveFolders(itemId, folderIds).catch(() => undefined);
    }
    await vault.load();
    return chosen.map((credential) => made.get(credential.id)).filter((id): id is string => Boolean(id));
  }

  return { credentials, importCredentials };
}
