import type { CompanyAbout } from '~/utils/vacancies/companyAbout';

export type CompanyAboutState =
  | { status: 'idle' | 'looking' | 'nothing' | 'failed' }
  | { status: 'found'; about: CompanyAbout };

const STORAGE_PREFIX = 'pave:company-about:';

/**
 * "Over {bedrijf}" (iOS EmployerAboutModel): from this browser first, otherwise once from the web through Ayla
 * (function company-about), and only when asked.
 */
export function useCompanyAbout(company: () => string, city: () => string | undefined) {
  const functions = useVacancyFunctions();
  const state = ref<CompanyAboutState>({ status: 'idle' });
  const storageKey = computed(() => `${STORAGE_PREFIX}${companyKey(company(), city())}`);
  // Ayla can look up a real company; not a job site's "Via …".
  const canLookUp = computed(() => Boolean(company().trim()) && !isVacancyViaSite(company()));

  function readKept() {
    try {
      const kept = JSON.parse(localStorage.getItem(storageKey.value) ?? 'null') as CompanyAbout | null;
      state.value = kept?.about && isCompanyAboutFresh(kept) ? { status: 'found', about: kept } : { status: 'idle' };
    } catch {
      state.value = { status: 'idle' };
    }
  }

  async function lookUp() {
    if (!canLookUp.value || state.value.status === 'looking') return;
    state.value = { status: 'looking' };
    const answer = await functions.call('company-about', { company: company(), ...(city() ? { city: city() } : {}) });
    if (answer === null) {
      state.value = { status: 'failed' };
      return;
    }
    const about = parseCompanyAbout(answer);
    if (!about) {
      state.value = { status: 'nothing' };
      return;
    }
    try {
      localStorage.setItem(storageKey.value, JSON.stringify(about));
    } catch {
      // A full or blocked storage only means it is looked up again next time.
    }
    state.value = { status: 'found', about };
  }

  onMounted(readKept);
  watch(storageKey, readKept);

  return { state, canLookUp, lookUp };
}
