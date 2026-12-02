import type { Vacancy } from '~/types/ayla';

export interface SavedVacancy {
  vacancy: Vacancy;
  savedAt: string;
}

interface SavedVacanciesState {
  saved: SavedVacancy[];
  status: 'idle' | 'loading' | 'ready' | 'failed';
  problem: string | null;
  // Read by screen readers after saving or removing.
  announcement: string;
}

interface SavedRow {
  vacancy_id: string;
  vacancy: unknown;
  saved_at: string;
}

const SAVED_LIMIT = 100;

/**
 * The vacancies you kept (table saved_vacancies, the same rows iOS reads and writes): the vacancy as Ayla showed it,
 * with when you saved it. Saving shows at once and is taken back when the database refuses.
 */
export function useSavedVacancies() {
  const supabase = useUntypedSupabase();
  const state = useState<SavedVacanciesState>('pave-saved-vacancies', () => ({
    saved: [],
    status: 'idle',
    problem: null,
    announcement: '',
  }));

  const vacancies = computed(() => state.value.saved.map((entry) => entry.vacancy));

  function isSaved(vacancy: Vacancy) {
    return state.value.saved.some((entry) => entry.vacancy.id === vacancy.id);
  }

  async function load(quietly = false) {
    if (state.value.status === 'loading') return;
    if (!quietly || state.value.status === 'idle') state.value.status = 'loading';
    const { data, error } = await supabase
      .from('saved_vacancies')
      .select('vacancy_id,vacancy,saved_at')
      .order('saved_at', { ascending: false })
      .limit(SAVED_LIMIT);
    if (error) {
      state.value.status = 'failed';
      state.value.problem = VACANCY_SAVED_LOAD_FAILED;
      return;
    }
    // A vacancy this version cannot read is skipped, not the whole list.
    state.value.saved = ((data ?? []) as SavedRow[]).flatMap((row) => {
      const vacancy = parseVacancy(row.vacancy);
      return vacancy ? [{ vacancy, savedAt: row.saved_at }] : [];
    });
    state.value.status = 'ready';
    state.value.problem = null;
  }

  async function toggle(vacancy: Vacancy) {
    const before = state.value.saved;
    const isSaving = !isSaved(vacancy);
    state.value.problem = null;
    state.value.saved = isSaving
      ? [{ vacancy, savedAt: new Date().toISOString() }, ...before]
      : before.filter((entry) => entry.vacancy.id !== vacancy.id);
    state.value.announcement = isSaving ? VACANCY_SAVED : VACANCY_UNSAVED;

    const { error } = isSaving
      ? await supabase
          .from('saved_vacancies')
          .upsert({ vacancy_id: vacancy.id, vacancy }, { onConflict: 'user_id,vacancy_id', ignoreDuplicates: true })
      : await supabase.from('saved_vacancies').delete().eq('vacancy_id', vacancy.id);
    if (!error) return;
    state.value.saved = before;
    state.value.problem = isSaving ? VACANCY_SAVE_FAILED : VACANCY_UNSAVE_FAILED;
    state.value.announcement = state.value.problem;
  }

  return { state, vacancies, isSaved, load, toggle };
}
