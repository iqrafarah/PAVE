import type { Vacancy } from '~/types/ayla';

/**
 * The vacancies you apply for (table application_drafts, the drafts iOS keeps in your account), read only: "Wat
 * werkgevers vragen" counts them too. The applications themselves are shown by the Sollicitaties tab.
 */
export function useApplicationVacancies() {
  const supabase = useUntypedSupabase();
  const vacancies = useState<Vacancy[]>('pave-application-vacancies', () => []);

  async function load() {
    const { data, error } = await supabase
      .from('application_drafts')
      .select('vacancy:draft->vacancy')
      .is('deleted_at', null);
    if (error) return;
    vacancies.value = ((data ?? []) as { vacancy: unknown }[]).flatMap((row) => {
      const vacancy = parseVacancy(row.vacancy);
      return vacancy ? [vacancy] : [];
    });
  }

  return { vacancies, load };
}
