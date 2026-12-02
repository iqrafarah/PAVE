import type { AylaRequestContext, OpenVacancy, Vacancy, VacancyTask } from '~/types/ayla';
import { vacancyCompareQuestion, vacancyGapsQuestion, vacancyPracticeQuestion } from './vacancyMessages';

export type VacancyTab = 'found' | 'saved' | 'applications';
export type VacancyOrder = 'asFound' | 'bestMatch';
export type VacancyEmployerFilter = 'any' | 'direct' | 'agency';

/** Narrowing down and ordering vacancies (iOS VacancyFilter): place, hours, direct or agency, and best match first. */
export interface VacancyFilter {
  order: VacancyOrder;
  city: string | null;
  employment: NonNullable<Vacancy['employment']> | null;
  employer: VacancyEmployerFilter;
}

export const VACANCY_COMPARE_MAX = 3;
/** A question from a vacancy waits this long for the chat page to open its conversation (iOS waits 250 ms). */
export const VACANCY_QUESTION_DELAY_MS = 150;
export const VACANCY_APPLY_STORAGE_KEY = 'pave:apply:vacancy';
export const VACANCY_APPLY_PATH = '/sollicitatie/nieuw';
export const VACANCIES_PATH = '/vacatures';
/** The tints in the order Figma uses them for a list of cards (iOS VacancyCard.tints). */
export const VACANCY_TINTS = [
  'from-card-tint-rose',
  'from-card-tint-green',
  'from-card-tint-lavender',
  'from-card-tint-apricot',
  'from-card-tint-lime',
];

// Recruitment and temp agencies in the Netherlands, recognised by their name (iOS VacancyAgency). Only a guess from
// the name, and said so where it is shown.
const AGENCY_NAMES = [
  'randstad', 'tempo-team', 'tempo team', 'adecco', 'youngcapital', 'young capital', 'start people', 'manpower',
  'olympia', 'unique', 'brunel', 'hays', 'michael page', 'page personnel', 'yacht', 'luba', 'tentoo', 'covebo',
  'otto work', 'timing', 'synergie', 'maandag', 'uitzendbureau', 'detacheer', 'detachering', 'recruitment', 'werving',
  'staffing', 'interim', 'jobsupport', 'tmi', 'level one', 'headfirst', 'computer futures', 'harvey nash',
];

export function emptyVacancyFilter(order: VacancyOrder = 'asFound'): VacancyFilter {
  return { order, city: null, employment: null, employer: 'any' };
}

export function isVacancyAgency(company: string) {
  const name = company.toLowerCase();
  return AGENCY_NAMES.some((agency) => name.includes(agency));
}

/** Of the skills Ayla compared, the share that fits, as a whole percentage; null when she compared none. */
export function vacancyMatchPercent(vacancy: Vacancy) {
  const total = vacancy.matches.length + vacancy.skillGap.length;
  return total ? Math.round((vacancy.matches.length / total) * 100) : null;
}

/** How many filters narrow the list; the order does not count. */
export function activeVacancyFilters(filter: VacancyFilter) {
  return [filter.city !== null, filter.employment !== null, filter.employer !== 'any'].filter(Boolean).length;
}

export function applyVacancyFilter(filter: VacancyFilter, vacancies: Vacancy[]) {
  const kept = vacancies.filter((vacancy) => {
    if (filter.city && vacancy.city?.trim().toLowerCase() !== filter.city.toLowerCase()) return false;
    if (filter.employment && vacancy.employment !== filter.employment) return false;
    if (filter.employer === 'direct') return !isVacancyAgency(vacancy.company);
    if (filter.employer === 'agency') return isVacancyAgency(vacancy.company);
    return true;
  });
  if (filter.order !== 'bestMatch') return kept;
  // Stable: equal matches keep the order Ayla found them in.
  return kept
    .map((vacancy, index) => ({ vacancy, index, percent: vacancyMatchPercent(vacancy) ?? -1 }))
    .sort((a, b) => b.percent - a.percent || a.index - b.index)
    .map((entry) => entry.vacancy);
}

/** The places in these vacancies, for the filter, most common first. */
export function vacancyCities(vacancies: Vacancy[]) {
  const counts = new Map<string, number>();
  for (const vacancy of vacancies) {
    const city = vacancy.city?.trim();
    if (city) counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([city]) => city);
}

/** "Via werkzoeken.nl" is a job site, not the company itself. */
export function isVacancyViaSite(company: string) {
  return company.startsWith('Via ');
}

function cut(text: string, max: number) {
  return text.trim().slice(0, max);
}

/** A vacancy as its card shows it, within the limits the server accepts (iOS AylaRequest.OpenVacancy). */
export function toOpenVacancy(vacancy: Vacancy): OpenVacancy {
  const skills = (links: Vacancy['matches']) => links.map((link) => cut(link.skill, 120)).filter(Boolean).slice(0, 8);
  const city = vacancy.city ? cut(vacancy.city, 200) : '';
  const summary = vacancy.summary ? cut(vacancy.summary, 600) : '';
  return {
    title: cut(vacancy.title, 200),
    company: cut(vacancy.company, 200),
    ...(city ? { city } : {}),
    ...(summary ? { summary } : {}),
    matches: skills(vacancy.matches),
    skillGap: skills(vacancy.skillGap),
  };
}

/**
 * A button on one vacancy, or on two or three picked to compare (iOS AylaChatModel.question): the question for the
 * chat and what goes to Ayla with it. Null when the vacancies do not fit the task.
 */
export function vacancyTaskRequest(task: Exclude<VacancyTask, 'prepare'>, vacancies: Vacancy[]) {
  const [first] = vacancies;
  if (!first) return null;
  if (task === 'compare') {
    if (vacancies.length < 2 || vacancies.length > VACANCY_COMPARE_MAX) return null;
    const context: AylaRequestContext = { screen: 'vacancies', compare: vacancies.map(toOpenVacancy), task };
    return { text: vacancyCompareQuestion(vacancies), context };
  }
  const context: AylaRequestContext = { screen: 'vacancies', vacancy: toOpenVacancy(first), task };
  return { text: task === 'gaps' ? vacancyGapsQuestion(first) : vacancyPracticeQuestion(first), context };
}

/** Reads a vacancy kept as JSON (saved_vacancies.vacancy, a draft's vacancy); null when it is not one. */
export function parseVacancy(value: unknown): Vacancy | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Partial<Vacancy>;
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string' || typeof raw.company !== 'string') return null;
  return {
    ...(raw as Vacancy),
    source: raw.source ?? 'web',
    matches: Array.isArray(raw.matches) ? raw.matches : [],
    skillGap: Array.isArray(raw.skillGap) ? raw.skillGap : [],
  };
}

/** The same vacancy only once, the first one kept. */
export function uniqueVacancies(vacancies: Vacancy[]) {
  const seen = new Set<string>();
  return vacancies.filter((vacancy) => !seen.has(vacancy.id) && seen.add(vacancy.id));
}
