import type { Vacancy } from '~/types/ayla';

/** "Solliciteren": hands the vacancy to the page that makes the CV and the letter. */
export function useVacancyApply() {
  function apply(vacancy: Vacancy) {
    try {
      sessionStorage.setItem(VACANCY_APPLY_STORAGE_KEY, JSON.stringify(vacancy));
    } catch {
      // Without storage the page opens without a vacancy and asks for one itself.
    }
    return navigateTo(VACANCY_APPLY_PATH);
  }

  return { apply };
}
