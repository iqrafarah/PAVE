import type { ApplyDraft } from '~/types/apply';

// The user's applications (iOS SupabaseApplicationDraftService): one row per vacancy in `application_drafts`, read and
// written with the user's own session, so row level security decides. The draft is kept whole, in the shape iOS writes
// it. A deleted one stays as a row without a draft, so the iPhone removes it too.

type ApplicationsStatus = 'idle' | 'loading' | 'ready' | 'failed' | 'unavailable';

interface ApplicationsState {
  drafts: ApplyDraft[];
  status: ApplicationsStatus;
}

interface DraftRow {
  id: string;
  draft: unknown;
  updated_at: string;
  deleted_at: string | null;
}

const TABLE = 'application_drafts';
/** A table or column that is not there means the migration has not run yet. */
const NOT_SET_UP = ['PGRST204', 'PGRST205', '42P01', '42703'];

export function useApplications() {
  const supabase = useUntypedSupabase();
  const state = useState<ApplicationsState>('applications', () => ({ drafts: [], status: 'idle' }));

  /** Shows the loading state only the first time; after that the list stays while it refreshes. */
  async function load() {
    if (state.value.status !== 'ready') state.value.status = 'loading';
    const { data, error } = await supabase.from(TABLE).select('id,draft,updated_at,deleted_at');
    if (error) {
      if (import.meta.dev) console.error('application_drafts: could not load', error);
      state.value.status = NOT_SET_UP.includes(error.code ?? '') ? 'unavailable' : 'failed';
      return false;
    }
    state.value.drafts = ((data ?? []) as DraftRow[])
      .filter((row) => row.deleted_at === null)
      .map((row) => readApplyDraft(row.draft))
      .filter((draft): draft is ApplyDraft => draft !== null && Boolean(draft.vacancy.id));
    state.value.status = 'ready';
    return true;
  }

  function find(id: string | null | undefined) {
    return id ? (state.value.drafts.find((draft) => draft.vacancy.id === id) ?? null) : null;
  }

  /** Writes the whole draft; the one changed last wins, as between two iPhones. */
  async function save(draft: ApplyDraft) {
    const copy = cloneApplyDraft(draft);
    const { error } = await supabase
      .from(TABLE)
      .upsert({ id: copy.vacancy.id, draft: copy, updated_at: fromSwiftDate(copy.updatedAt).toISOString(), deleted_at: null }, { onConflict: 'user_id,id' });
    if (error) {
      if (import.meta.dev) console.error('application_drafts: could not save', error);
      return false;
    }
    const index = state.value.drafts.findIndex((kept) => kept.vacancy.id === copy.vacancy.id);
    if (index >= 0) state.value.drafts[index] = copy;
    else state.value.drafts.push(copy);
    return true;
  }

  async function remove(id: string) {
    const now = new Date().toISOString();
    const { error } = await supabase.from(TABLE).upsert({ id, draft: null, updated_at: now, deleted_at: now }, { onConflict: 'user_id,id' });
    if (error) {
      if (import.meta.dev) console.error('application_drafts: could not delete', error);
      return false;
    }
    state.value.drafts = state.value.drafts.filter((draft) => draft.vacancy.id !== id);
    return true;
  }

  return { state, load, find, save, remove };
}
