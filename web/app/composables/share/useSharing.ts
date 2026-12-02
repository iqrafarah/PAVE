import type {
  FairApplication, FairCard, ProfileShare, ShareContent, ShareDays, ShareDocumentKind, ShareDraft, ShareLook, ShareSelection,
} from '~/types/share';

// Your shares in the account (iOS SharingModel and SupabaseShareService): making one, pausing, extending and taking it
// back, who looked, your selections and what you left at the fair. The same tables as the iPhone, so a share made here
// shows there and the other way round. Row-level security keeps it to your own rows.

type SharingStatus = 'loading' | 'ready' | 'notSetUp' | 'failed';

interface SharingState {
  status: SharingStatus;
  shares: ProfileShare[];
  /** Null while the table is not there. */
  selections: ShareSelection[] | null;
  fairApplications: FairApplication[] | null;
  /** A share being changed, so its buttons wait. */
  busyShareId: string | null;
  isCreating: boolean;
  problem: string | null;
}

interface LookRow {
  id: string;
  viewed_at: string;
  action: string;
  viewer_name: string | null;
  viewer_organisation: string | null;
}

interface ShareRow {
  id: string;
  code: string;
  title: string;
  recipient_name: string;
  recipient_organisation: string | null;
  purpose: string | null;
  template: string;
  item_ids: string[];
  content: ShareContent | null;
  allows_download: boolean;
  expires_at: string;
  paused_at: string | null;
  revoked_at: string | null;
  created_at: string;
  profile_share_views?: LookRow[];
}

interface SelectionRow {
  id: string;
  name: string;
  template: string;
  item_ids: string[];
  brief_ids: string[] | null;
  headline: string | null;
  includes_email: boolean | null;
  file_ids: string[] | null;
  hidden_file_ids?: string[] | null;
  summary: string | null;
  duration_days: number | null;
}

interface FairRow {
  id: string;
  employer_slug: string;
  vacancy_id: string;
  vacancy_title: string;
  card: FairCard | null;
  status: string;
  invited_for: string | null;
  invitation_message: string | null;
  answer: string | null;
  created_at: string;
}

const SHARE_SELECT = '*,profile_share_views(id,viewed_at,action,viewer_name,viewer_organisation)';
const DOCUMENTS_BUCKET = 'profile-shares';

function toLook(row: LookRow): ShareLook {
  return {
    id: row.id,
    date: row.viewed_at,
    action: row.action === 'download' ? 'download' : 'view',
    viewerName: row.viewer_name,
    viewerOrganisation: row.viewer_organisation,
  };
}

function toShare(row: ShareRow): ProfileShare {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    recipientName: row.recipient_name,
    recipientOrganisation: row.recipient_organisation,
    purpose: row.purpose,
    template: isShareTemplate(row.template) ? row.template : 'employer',
    itemIds: row.item_ids ?? [],
    content: row.content ?? {},
    allowsDownload: row.allows_download,
    expiresAt: row.expires_at,
    pausedAt: row.paused_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    looks: (row.profile_share_views ?? []).map(toLook).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

function toSelection(row: SelectionRow): ShareSelection | null {
  if (!isShareTemplate(row.template)) return null;
  return {
    id: row.id,
    name: row.name,
    template: row.template,
    itemIds: row.item_ids ?? [],
    briefIds: row.brief_ids ?? [],
    headline: row.headline ?? '',
    includesEmail: row.includes_email ?? true,
    fileIds: row.file_ids ?? [],
    hiddenFileIds: row.hidden_file_ids ?? [],
    summary: row.summary ?? '',
    days: isShareDays(row.duration_days) ? row.duration_days : null,
  };
}

function nameFromSlug(slug: string) {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function useSharing() {
  const supabase = useUntypedSupabase();
  const state = useState<SharingState>('pave-sharing', () => ({
    status: 'loading',
    shares: [],
    selections: null,
    fairApplications: null,
    busyShareId: null,
    isCreating: false,
    problem: null,
  }));
  // Whether share_profiles.hidden_file_ids exists: seen in a row that was read (iOS does the same).
  const hasHiddenFiles = useState('pave-sharing-hidden-files', () => false);

  const live = computed(() => state.value.shares.filter((share) => isShareLive(share)));
  const ended = computed(() => state.value.shares.filter((share) => !isShareLive(share)));

  function find(id: string | null) {
    return id ? (state.value.shares.find((share) => share.id === id) ?? null) : null;
  }

  async function loadShares() {
    const { data, error } = await supabase.from('profile_shares').select(SHARE_SELECT).order('created_at', { ascending: false }).limit(200);
    if (error) {
      if (isNotThereYet(error)) state.value.status = 'notSetUp';
      else if (!state.value.shares.length) state.value.status = 'failed';
      return;
    }
    state.value.shares = (data as ShareRow[]).map(toShare);
    state.value.status = 'ready';
  }

  async function loadSelections() {
    const { data, error } = await supabase.from('share_profiles').select('*').order('updated_at', { ascending: false }).limit(50);
    if (error) return;
    const rows = data as SelectionRow[];
    if (rows.some((row) => 'hidden_file_ids' in row)) hasHiddenFiles.value = true;
    state.value.selections = rows.map(toSelection).filter((selection) => selection !== null);
  }

  async function loadFairApplications() {
    const { data, error } = await supabase.from('fair_applications').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) return;
    const rows = data as FairRow[];
    const slugs = [...new Set(rows.map((row) => row.employer_slug))];
    const names = new Map<string, string>();
    if (slugs.length) {
      const { data: employers } = await supabase.from('fair_employers').select('slug,name').in('slug', slugs);
      for (const employer of (employers ?? []) as { slug: string; name: string }[]) names.set(employer.slug, employer.name);
    }
    state.value.fairApplications = rows
      .filter((row) => row.status === 'new' || row.status === 'invited' || row.status === 'declined')
      .map((row) => ({
        id: row.id,
        employerSlug: row.employer_slug,
        employerName: names.get(row.employer_slug) ?? nameFromSlug(row.employer_slug),
        vacancyId: row.vacancy_id,
        vacancyTitle: row.vacancy_title,
        card: row.card ?? {},
        status: row.status as FairApplication['status'],
        invitedFor: row.invited_for,
        invitationMessage: row.invitation_message?.trim() || null,
        answer: row.answer === 'accepted' || row.answer === 'declined' ? row.answer : null,
        createdAt: row.created_at,
      }));
  }

  async function load() {
    await Promise.all([loadShares(), loadSelections(), loadFairApplications()]);
  }

  /** Makes the share; returns it, or null when it failed. */
  async function create(draft: ShareDraft): Promise<ProfileShare | null> {
    if (shareDraftProblem(draft) || state.value.isCreating) return null;
    state.value.isCreating = true;
    state.value.problem = null;
    const { data, error } = await supabase
      .from('profile_shares')
      .insert({
        title: draft.title.trim(),
        recipient_name: draft.recipientName.trim(),
        recipient_organisation: draft.recipientOrganisation.trim() || null,
        purpose: draft.purpose.trim() || null,
        template: draft.template,
        item_ids: draft.itemIds,
        content: draft.content,
        allows_download: draft.allowsDownload,
        expires_at: shareEnd(draft.days).toISOString(),
      })
      .select('*')
      .single();
    state.value.isCreating = false;
    if (error || !data) {
      state.value.problem = SHARE_ACTION_FAILED;
      return null;
    }
    const share = toShare(data as ShareRow);
    state.value.shares = [share, ...state.value.shares];
    return share;
  }

  /**
   * Keeps the pdfs of the CV and the letter with a share that was just made (iOS SharingModel.create): in the bucket
   * under your own folder and the share, then their paths in its content. The link already works without them.
   */
  async function attachDocuments(share: ProfileShare, files: Partial<Record<ShareDocumentKind, Blob>>) {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return false;
    const documents: Record<string, string> = {};
    for (const [kind, file] of Object.entries(files)) {
      if (!file) continue;
      const path = `${user.id}/${share.id.toLowerCase()}/${kind}.pdf`;
      const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).upload(path, file, { contentType: 'application/pdf', upsert: true });
      if (error) return false;
      documents[kind] = path;
    }
    if (!Object.keys(documents).length) return false;
    const content = { ...share.content, documents };
    const { data, error } = await supabase.from('profile_shares').update({ content }).eq('id', share.id).select('id');
    if (error || !data?.length) return false;
    state.value.shares = state.value.shares.map((entry) => (entry.id === share.id ? { ...entry, content } : entry));
    return true;
  }

  async function change(share: ProfileShare, fields: Record<string, unknown>, apply: (share: ProfileShare) => ProfileShare) {
    if (state.value.busyShareId) return false;
    state.value.busyShareId = share.id;
    state.value.problem = null;
    const { data, error } = await supabase.from('profile_shares').update(fields).eq('id', share.id).select('id');
    state.value.busyShareId = null;
    if (error || !data?.length) {
      state.value.problem = SHARE_ACTION_FAILED;
      return false;
    }
    state.value.shares = state.value.shares.map((entry) => (entry.id === share.id ? apply(entry) : entry));
    return true;
  }

  function setPaused(share: ProfileShare, isPaused: boolean) {
    const pausedAt = isPaused ? new Date().toISOString() : null;
    return change(share, { paused_at: pausedAt }, (entry) => ({ ...entry, pausedAt }));
  }

  function extend(share: ProfileShare, days: ShareDays) {
    const expiresAt = shareEnd(days, Math.max(new Date(share.expiresAt).getTime(), Date.now())).toISOString();
    return change(share, { expires_at: expiresAt }, (entry) => ({ ...entry, expiresAt }));
  }

  /** For good: the database wipes what was kept with it; the pdfs an iPhone put with it go too. */
  async function revoke(share: ProfileShare) {
    const revokedAt = new Date().toISOString();
    const documents = Object.values(share.content.documents ?? {});
    const isRevoked = await change(share, { revoked_at: revokedAt }, (entry) => ({
      ...entry, revokedAt, pausedAt: null, content: {}, itemIds: [],
    }));
    if (isRevoked && documents.length) await supabase.storage.from(DOCUMENTS_BUCKET).remove(documents);
    return isRevoked;
  }

  /** Keeps a new or changed selection; false when it could not be kept. */
  async function saveSelection(selection: ShareSelection) {
    state.value.problem = null;
    const row: Record<string, unknown> = {
      name: selection.name.trim(),
      template: selection.template,
      item_ids: selection.itemIds,
      brief_ids: selection.briefIds,
      headline: selection.headline.trim() || null,
      includes_email: selection.includesEmail,
      file_ids: selection.fileIds,
      summary: selection.summary.trim().slice(0, SHARE_SUMMARY_LIMIT) || null,
      duration_days: selection.days,
    };
    if (selection.hiddenFileIds.length || hasHiddenFiles.value) row.hidden_file_ids = [...selection.hiddenFileIds].sort();
    const query = selection.id
      ? supabase.from('share_profiles').update(row).eq('id', selection.id)
      : supabase.from('share_profiles').insert(row);
    const { data, error } = await query.select('*').single();
    const kept = data ? toSelection(data as SelectionRow) : null;
    if (error || !kept) {
      state.value.problem = SHARE_SELECTION_SAVE_FAILED;
      return false;
    }
    state.value.selections = [kept, ...(state.value.selections ?? []).filter((entry) => entry.id !== kept.id)];
    return true;
  }

  async function deleteSelection(id: string) {
    state.value.problem = null;
    const { data, error } = await supabase.from('share_profiles').delete().eq('id', id).select('id');
    if (error || !data?.length) {
      state.value.problem = SHARE_SELECTION_DELETE_FAILED;
      return false;
    }
    state.value.selections = (state.value.selections ?? []).filter((entry) => entry.id !== id);
    return true;
  }

  /** "Ik kom" or "Kan niet" on an invitation of the fair; the database only lets you change that answer. */
  async function answer(id: string, accepted: boolean) {
    const { data, error } = await supabase
      .from('fair_applications')
      .update({ answer: accepted ? 'accepted' : 'declined' })
      .eq('id', id)
      .select('id');
    if (error || !data?.length) return false;
    await loadFairApplications();
    return true;
  }

  return {
    state, live, ended, find, load, loadShares, loadFairApplications, create, attachDocuments, setPaused, extend, revoke, saveSelection,
    deleteSelection, answer,
  };
}
