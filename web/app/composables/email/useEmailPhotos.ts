// The PAVE profile photo of the people you mail with, when they use PAVE too (migration 20261202120000,
// email_people_photos). Avatars ask for their address; the asks of one moment go to the database together, and what came
// back is kept for this tab: a link per address, or null when that person has no PAVE photo. Without the migration
// nothing is asked again and everyone keeps their initials.
const AVATAR_BUCKET = 'pave-avatars';
/** Signed links last an hour; asked again a little before that. */
const LINK_SECONDS = 3600;
const BATCH_SIZE = 100;

let queued = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | undefined;

export function useEmailPhotos() {
  const supabase = useUntypedSupabase();
  const photos = useState<Record<string, string | null>>('pave-email-photos', () => ({}));
  const isAvailable = useState('pave-email-photos-available', () => true);

  async function flush() {
    const addresses = [...queued];
    queued = new Set();
    for (let start = 0; start < addresses.length; start += BATCH_SIZE) {
      const batch = addresses.slice(start, start + BATCH_SIZE);
      const { data, error } = await supabase.rpc('email_people_photos', { addresses: batch });
      if (error) {
        isAvailable.value = false;
        return;
      }
      const rows = (data ?? []) as { address: string; avatar_path: string | null; avatar_url: string | null }[];
      const paths = rows.flatMap((row) => (row.avatar_path ? [row.avatar_path] : []));
      const signed = paths.length ? (await supabase.storage.from(AVATAR_BUCKET).createSignedUrls(paths, LINK_SECONDS)).data ?? [] : [];
      const linkOf = new Map(signed.flatMap((entry: { path: string | null; signedUrl: string }) => (entry.path && entry.signedUrl ? [[entry.path, entry.signedUrl]] : [])));
      const next = { ...photos.value };
      for (const address of batch) next[address] = null;
      for (const row of rows) next[row.address] = (row.avatar_path && linkOf.get(row.avatar_path)) || row.avatar_url || null;
      photos.value = next;
    }
  }

  /** The photo of this address, once known; asking starts the lookup. */
  function photoOf(address: string) {
    const key = address.trim().toLowerCase();
    if (!(key in photos.value) && isAvailable.value && !import.meta.server && !queued.has(key)) {
      queued.add(key);
      clearTimeout(flushTimer);
      flushTimer = setTimeout(flush, 50);
    }
    return photos.value[key] ?? null;
  }

  return { photoOf };
}
