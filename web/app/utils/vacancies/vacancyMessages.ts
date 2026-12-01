import type { AylaStatus, Vacancy, VacancySearch } from '~/types/ayla';

// The words of Vacatures (iOS AylaMessages, EmployerMessages and the compass in PlanMessages). Kept in docs/ui-teksten.md.

export const VACANCIES_TITLE = 'Vacatures';
export const VACANCIES_PAGE_HINT = 'Wat Ayla laatst vond, wat je bewaarde en je sollicitaties.';
export const VACANCY_TITLE = 'Vacature';
export const VACANCY_BACK = 'Terug naar de vacatures';
export const VACANCIES_LOADING = 'Vacatures laden…';
export const VACANCY_GONE = 'Deze vacature staat niet meer bij wat Ayla vond of wat je bewaarde.';

export const VACANCY_TAB_FOUND = 'Gevonden';
export const VACANCY_TAB_SAVED = 'Bewaard';
export const VACANCY_TAB_APPLICATIONS = 'Sollicitaties';

export const VACANCY_SAVE = 'Bewaren';
export const VACANCY_SAVED_LABEL = 'Bewaard';
export const VACANCY_SAVED = 'Vacature bewaard';
export const VACANCY_UNSAVED = 'Niet meer bewaard';
export const VACANCY_SAVE_FAILED = 'Bewaren lukte niet. Probeer het opnieuw.';
export const VACANCY_UNSAVE_FAILED = 'Dat lukte niet. Probeer het opnieuw.';
export const VACANCY_SAVED_LOAD_FAILED = 'Je bewaarde vacatures konden niet worden geladen.';
export const VACANCY_FOUND_LOAD_FAILED = 'Wat Ayla laatst vond kon niet worden geladen.';
export const VACANCY_RETRY = 'Opnieuw proberen';

export const VACANCY_FOUND_EMPTY_TITLE = 'Nog geen vacatures';
export const VACANCY_FOUND_EMPTY_ON_PAGE =
  'Vraag Ayla om vacatures te zoeken die bij je passen. Wat ze vindt, staat daarna ook hier.';
export const VACANCY_SAVED_EMPTY_TITLE = 'Nog niets bewaard';
export const VACANCY_SAVED_EMPTY =
  'Klik op Bewaren bij een vacature om hem hier terug te vinden, ook op je andere apparaten.';
export const VACANCY_SEARCH_WITH_AYLA = 'Zoek met Ayla';
export const VACANCY_SEARCH_ASK = 'Zoek vacatures die bij me passen';

export const VACANCY_OPEN = 'Lees de hele vacature';
export const VACANCY_OPENS_OUTSIDE = '(opent bij de werkgever, in een nieuw tabblad)';
export const VACANCY_OPEN_HINT = 'Opent de vacature';
export const VACANCY_FROM_TEXT = 'Uit de vacaturetekst';
export const VACANCY_FITS = 'Past bij jou';
export const VACANCY_MISSING = 'Wat je nog mist';
export const VACANCY_MATCH_NOTE =
  'Ayla vergeleek je kluis met een stukje van de vacaturetekst. Het is een inschatting, geen oordeel.';
export const VACANCY_NO_MATCH = 'Ayla heeft deze vacature nog niet met je kluis vergeleken. Vraag het haar met Vraag Ayla.';
export const VACANCY_ASK_BUTTON = 'Vraag Ayla';
export const VACANCY_GAP_ASK_HINT = 'Vraagt Ayla hoe je dit kunt halen';
export const VACANCY_EXAMPLE = 'Voorbeeld';

export const VACANCY_ACTION_GAPS = 'Wat mis ik?';
export const VACANCY_ACTION_PREPARE = 'Solliciteren';
export const VACANCY_ACTION_PRACTICE = 'Oefen gesprek';
export const VACANCY_ACTION_COMPARE = 'Vergelijk';
export const VACANCY_ACTION_COMPARE_CHOSEN = 'Gekozen';
export const VACANCY_COMPARE_HINT = 'Kies nog een vacature om te vergelijken';
export const VACANCY_COMPARE_FULL = 'Je kunt er 3 tegelijk vergelijken';
export const VACANCY_COMPARE_CLEAR = 'Stop met kiezen';
export const VACANCY_PRACTICE_STOP = 'Stoppen';
export const VACANCY_PRACTICE_STOP_QUESTION = 'Ik wil stoppen met oefenen.';

export const VACANCY_ORDER_LABEL = 'Volgorde';
export const VACANCY_ORDER_AS_FOUND = 'Zoals gevonden';
export const VACANCY_ORDER_BEST_MATCH = 'Beste match eerst';
export const VACANCY_FILTER = 'Filter';
export const VACANCY_FILTER_PLACE = 'Plaats';
export const VACANCY_FILTER_HOURS = 'Uren';
export const VACANCY_FILTER_EMPLOYER = 'Werkgever';
export const VACANCY_FILTER_ALL = 'Alle';
export const VACANCY_FULL_TIME = 'Fulltime';
export const VACANCY_PART_TIME = 'Part-time';
export const VACANCY_EMPLOYER_DIRECT = 'Direct bij het bedrijf';
export const VACANCY_EMPLOYER_AGENCY = 'Uitzendbureau of bemiddelaar';
export const VACANCY_EMPLOYER_HINT = 'Herkend aan de naam van het bedrijf; dat kan een keer mis zijn.';
export const VACANCY_FILTER_CLEAR = 'Wis filters';
export const VACANCY_FILTER_NONE = 'Geen vacature past bij deze filters.';
export const VACANCY_FILTER_NONE_HINT = 'Zet een filter weer op Alle om meer te zien.';
export const VACANCY_MATCH_HINT = 'Een inschatting uit een stukje van de vacaturetekst';
export const VACANCY_NO_DATA = 'Zonder je kluis';

export const EMPLOYER_LOOK_UP = 'Laat Ayla opzoeken';
export const EMPLOYER_TRY_AGAIN = 'Opnieuw opzoeken';
export const EMPLOYER_LOOK_UP_HINT =
  'Ayla zoekt op het web wat er voor een sollicitant toe doet. Alleen de naam en de plaats van het bedrijf gaan mee, niets over jou.';
export function employerShared(recipient: string, looks: number) {
  if (looks === 0) return `Je deelt met ${recipient}, nog niet bekeken`;
  return looks === 1 ? `Je deelt met ${recipient}, 1 keer bekeken` : `Je deelt met ${recipient}, ${looks} keer bekeken`;
}
export const EMPLOYER_AGENCY = 'Uitzendbureau of bemiddelaar (herkend aan de naam)';
export const EMPLOYER_SOURCES = 'Bronnen';
export const EMPLOYER_FAILED = 'Opzoeken lukte nu niet. Probeer het opnieuw.';
export const EMPLOYER_OPENS_OUTSIDE = '(opent de website van het bedrijf, in een nieuw tabblad)';

export const COMPASS_TITLE = 'Wat werkgevers vragen';
export const COMPASS_BACK = 'Terug naar Vacatures';
export const COMPASS_NEXT = 'Hier haal je het meest uit';
export const COMPASS_MISSING = 'Wat je nog mist';
export const COMPASS_HAVE = 'Wat je al kunt laten zien';
export const COMPASS_MATCHED_ONLY = 'Past volgens de vacature; zet er bewijs van in je kluis.';
export const COMPASS_TO_PLAN = 'Zet in een plan';
export const COMPASS_ADDED = 'In je plan';
export const COMPASS_NEW_PLAN = 'Nieuw plan';
export const COMPASS_ASK = 'Vraag Ayla';
export const COMPASS_EMPTY_TITLE = 'Nog geen vacatures';
export const COMPASS_EMPTY = 'Zoek of bewaar vacatures met Ayla. Dan zie je hier wat ze vragen en wat je nog mist.';
export const COMPASS_CARD_ALL_SET = 'Wat de vacatures vragen en wat je al kunt laten zien';
export const COMPASS_PLAN_FAILED = 'Dat lukte niet. Probeer het opnieuw.';
export const COMPASS_EVIDENCE_STEP = 'Zet je bewijs in je kluis';
export const COMPASS_EVIDENCE_STEP_SUMMARY = 'Een certificaat, project of feedback waaruit blijkt dat je het kunt.';
export const COMPASS_VERIFY_STEP = 'Laat het verifiëren';
export const COMPASS_VERIFY_STEP_SUMMARY = 'Geverifieerd bewijs weegt zwaarder bij een werkgever.';

const dayAndMonth = (date: Date) => new Intl.DateTimeFormat(paveLocale(), { day: 'numeric', month: 'long' }).format(date);

function vacancyCount(count: number) {
  return count === 1 ? '1 vacature' : `${count} vacatures`;
}

function searchTerms(what: string, also?: string) {
  return also ? `${what} en ${also}` : what;
}

/** One line where "Ayla denkt na…" stands, while Ayla searches or compares (iOS AylaMessages.activity). */
export function vacancyActivity(status: AylaStatus) {
  if (status.kind === 'vacancySearch') {
    const terms = searchTerms(status.what, status.also);
    return status.where ? `Ayla zoekt vacatures: ${terms} in ${status.where}…` : `Ayla zoekt vacatures: ${terms}…`;
  }
  const vacancies = vacancyCount(status.count);
  if (!status.withVault) return `Ayla bekijkt ${vacancies}…`;
  if (status.chosen && status.chosen > 0) return `Ayla vergelijkt ${vacancies} met wat je koos…`;
  return `Ayla vergelijkt ${vacancies} met je kluis…`;
}

export function vacancySearchedFor(search: VacancySearch) {
  const terms = searchTerms(search.what, search.also);
  return search.where ? `Gezocht op: ${terms} in ${search.where}` : `Gezocht op: ${terms}`;
}

export function vacancyUsedVault(categories: string[]) {
  return `Uit je kluis: ${categories.join(', ')}`;
}

/** "2 van 3 vaardigheden passen": of the skills Ayla found in the piece of text she saw. */
export function vacancyFitCount(fits: number, total: number) {
  if (total === 1) return fits === 1 ? 'De vaardigheid die Ayla vond past' : 'De vaardigheid die Ayla vond mis je nog';
  return `${fits} van ${total} vaardigheden passen`;
}

/** "Geplaatst op 20 november", from the day the source gives ("2026-11-20"); null when that is not a day. */
export function vacancyPosted(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : `Geplaatst op ${dayAndMonth(date)}`;
}

export function vacancyTextNote(source: Vacancy['source']) {
  if (source === 'web') return 'Een stukje van de pagina waar Ayla deze vacature vond. Controleer de hele vacature op die site.';
  if (source === 'jooble') return 'Een stukje van de tekst, zoals Jooble het geeft. De hele vacature lees je bij de werkgever.';
  if (source === 'example') return 'Een verzonnen vacature, als voorbeeld.';
  return 'Een stukje van de tekst, zoals Adzuna het geeft. De hele vacature lees je bij de werkgever.';
}

/** Where the vacancies come from, under the list and the vacancy. */
export function vacancySource(source: Vacancy['source']) {
  if (source === 'adzuna') return 'Vacatures via Adzuna';
  if (source === 'jooble') return 'Vacatures via Jooble';
  if (source === 'web') return 'Gevonden op internet';
  if (source === 'example') return 'Voorbeeldvacature';
  return null;
}

export const vacancyMatch = (percent: number) => `${percent}% match`;
export const vacancyFilterCount = (count: number) => (count ? `${VACANCY_FILTER} (${count})` : VACANCY_FILTER);
export const vacancyShown = (shown: number, total: number) =>
  shown === total ? vacancyCount(total) : `${shown} van ${total} vacatures`;
export const vacancyCompareButton = (count: number) => `Vergelijk ${count} vacatures`;
export const vacancyTabLabel = (title: string, count: number) => (count > 0 ? `${title}, ${count}` : title);

function nameOf(vacancy: Pick<Vacancy, 'title' | 'company'>) {
  return `${vacancy.title} bij ${vacancy.company}`;
}

export function vacancyCompareQuestion(vacancies: Vacancy[]) {
  const names = vacancies.map(nameOf);
  const list = names.length > 2 ? `${names.slice(0, -1).join(', ')} en ${names.at(-1)}` : names.join(' met ');
  return `Vergelijk ${list}. Welke past het best bij mij?`;
}
export const vacancyGapsQuestion = (vacancy: Vacancy) =>
  `Wat mis ik nog voor ${vacancy.title} bij ${vacancy.company}, en hoe kom ik daar?`;
export const vacancyPracticeQuestion = (vacancy: Vacancy) =>
  `Oefen een sollicitatiegesprek met mij voor ${vacancy.title} bij ${vacancy.company}.`;
export const vacancyGapAsk = (skill: string, vacancy: Vacancy) => `Hoe kan ik ${skill} halen voor ${vacancy.title} bij ${vacancy.company}?`;
export const vacancyAsk = (vacancy: Vacancy) =>
  `Vertel meer over ${vacancy.title} bij ${vacancy.company}: waarom past die bij mij, en wat mis ik nog?`;
export const vacancyPracticeTitle = (vacancy: Vacancy) => `Oefengesprek · ${vacancy.company}`;

/** "Stop", "ik ben klaar", "genoeg zo": the practice ends after this answer. */
export function vacancyEndsPractice(text: string) {
  const said = text.toLowerCase().trim().replace(/^[\s.,!?]+/, '');
  return /^(stop|stoppen|klaar|genoeg|ik ben klaar|ik wil stoppen|genoeg zo|laten we stoppen)(?![\p{L}\d])/u.test(said);
}

export const employerTitle = (company: string) => `Over ${company}`;
export const employerLooking = (company: string) => `Ayla zoekt op wat er over ${company} te vinden is…`;
export const employerNothing = (company: string) =>
  `Ayla vond niets betrouwbaars over ${company}. Kijk anders op de website van het bedrijf.`;
export function employerFoundBy(foundAt: string) {
  const date = new Date(foundAt);
  return Number.isNaN(date.getTime())
    ? 'Opgezocht door Ayla. Controleer het bij de bronnen.'
    : `Opgezocht door Ayla op ${dayAndMonth(date)}. Controleer het bij de bronnen.`;
}

export function compassIntro(count: number) {
  return count === 1
    ? 'Over de vacature die je vond, bewaarde of waarop je solliciteert: wat ze vragen, wat je al kunt laten zien en wat je nog mist.'
    : `Over de ${count} vacatures die je vond, bewaarde of waarop je solliciteert: wat ze vragen, wat je al kunt laten zien en wat je nog mist.`;
}
export const compassAskedIn = (count: number, total: number) =>
  `Gevraagd in ${count} van de ${total} vacatures, en nog niet in je kluis.`;
export const compassCount = (count: number, total: number) => `${count} van ${total}`;
export const compassProof = (titles: string[], isVerified: boolean) =>
  isVerified ? `Geverifieerd: ${titles.slice(0, 2).join(', ')}` : `Bewijs: ${titles.slice(0, 2).join(', ')}`;
export const compassStep = (skill: string) => `Werk aan ${skill}`.slice(0, 80);
export const compassStepSummary = (count: number) =>
  count === 1 ? 'Een vacature die je bekeek vraagt hierom.' : `${count} vacatures die je bekeek vragen hierom.`;
export const compassCardHint = (skill: string, count: number, total: number) =>
  `Meest gevraagd wat je mist: ${skill} (${count} van ${total})`;
export const compassPlanName = (skill: string) => `${skill} leren`;
export const vacancyFoundCount = (count: number) => (count === 1 ? '1 vacature gevonden' : `${count} vacatures gevonden`);

// The strip above Ayla's field while a chat has vacancies (Figma Vacatureoverzicht: "2 vacatures", Plan maken, CV maken).
export const vacancyTrayCount = (count: number) => (count === 1 ? '1 vacature' : `${count} vacatures`);
export const VACANCY_TRAY_PLAN = 'Plan maken';
export const VACANCY_TRAY_APPLY = 'Solliciteren';
export const VACANCY_TRAY_PICK_PLAN = 'Klik op een vacature voor je plan';
export const VACANCY_TRAY_PICK_APPLY = 'Klik op een vacature voor je cv en brief';
export const VACANCY_TRAY_CANCEL = 'Niet kiezen';
