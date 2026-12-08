import type { AylaAppAction } from '~/types/ayla';
import type { AylaStepState, CalendarMoment } from './aylaActions';
import { actionIsOn } from './aylaActions';

// The words for what Ayla does in the app (iOS AylaActionWords.swift and AylaMessages.swift; docs/ui-teksten.md).

export const AYLA_ACTIONS_BUSY = 'Ayla doet dit voor je';
export const AYLA_ACTIONS_DONE = 'Ayla deed dit voor je';
export const AYLA_ACTIONS_SHOW = 'Stappen tonen';
export const AYLA_ACTIONS_HIDE = 'Stappen verbergen';
export const AYLA_ACTION_STATES: Record<AylaStepState, string> = {
  waiting: 'nog niet gedaan',
  running: 'bezig',
  done: 'gedaan',
  failed: 'niet gelukt',
};
export const AYLA_ACTION_PROGRESS = (step: number, total: number) => `${step} van ${total}`;

export const AYLA_ACTION_DONE = 'Gedaan.';
export const AYLA_ACTION_UNAVAILABLE = 'Dat lukt nu niet.';
export const AYLA_ACTION_UNKNOWN_VALUE = 'Dat kon ik niet instellen: die keuze ken ik niet.';
export const AYLA_ACTION_NOT_ON_WEB = 'Dat kan ik op de website niet zelf doen. In de app op je iPhone kan het wel.';
export const AYLA_ACTION_PAGE_MISSING = 'Die pagina is er op de website nog niet.';
export const AYLA_ACTION_COULD_NOT_CONTINUE = 'Verder gaan lukte nu niet. Probeer het zo opnieuw.';
export const AYLA_ACTION_NO_CURRENT_CHAT = 'Dit gesprek staat nog niet in je lijst, dus dat lukt nu nog niet. Probeer het zo opnieuw.';
export const AYLA_ACTION_NO_FOLDER = (name: string) => `Ik kon de map ${name} niet vinden.`;
export const AYLA_ACTION_FOLDER_EXISTS = (name: string) => `De map ${name} bestond al. Ik open hem.`;
export const AYLA_ACTION_NO_ITEM = (name: string) => `Ik kon ${name} niet vinden in je kluis.`;
export const AYLA_ACTION_NOT_ARCHIVED = (name: string) => `Ik kon ${name} niet vinden in het archief.`;
export const AYLA_ACTION_SKILL_THERE = (skill: string) => `${skill} staat er al bij.`;
export const AYLA_ACTION_NO_CHAT = (name: string) => `Ik kon geen gesprek vinden over ${name}.`;
export const AYLA_ACTION_NO_PLAN = (name?: string) =>
  name ? `Ik kon het plan ${name} niet vinden.` : 'Ik weet niet welk plan je bedoelt. Noem de naam van het plan.';
export const AYLA_ACTION_NO_STEP = (title: string) => `Ik kon de stap ${title} niet vinden in je plannen.`;
export const AYLA_ACTION_STEP_EXISTS = (title: string) => `De stap ${title} staat al in dat plan.`;
export const AYLA_ACTION_NO_PROJECT = (name: string) => `Ik kon het project ${name} niet vinden.`;
export const AYLA_ACTION_NO_APPLICATION = 'Voor welke vacature of welk bedrijf wil je een cv en brief maken? Zeg het maar, dan begin ik er een.';
export const AYLA_ACTION_NO_APPLICATION_FOUND = (name: string) => `Ik kon geen sollicitatie of vacature vinden bij ${name}.`;
export const AYLA_ACTION_NO_VACANCIES = 'Er zijn nog geen vacatures in dit gesprek. Vraag me eerst vacatures te zoeken.';
export const AYLA_ACTION_TOO_FEW_VACANCIES = (count: number) => `Zo veel vacatures zijn er niet. Er zijn er ${count}.`;
export const AYLA_ACTION_WHICH_VACANCY = 'Welke vacature wil je bewaren? Zeg bijvoorbeeld: bewaar de tweede.';
export const AYLA_ACTION_VACANCY_SAVED_BEFORE = (title: string, company: string) => `${title} bij ${company} had je al bewaard.`;
export const AYLA_ACTION_NO_VACANCY_FOR_PLAN = 'Ik weet niet voor welke vacature. Open de vacature of zeg welke van de getoonde vacatures je bedoelt.';
export const AYLA_ACTION_PLAN_MADE = (name: string) => `Het plan ${name} staat klaar bij Plan.`;
export const AYLA_ACTION_NOT_SHARING = (name: string) => `Je deelt nu niets met ${name}.`;
export const AYLA_ACTION_NO_INVITATION = (name: string) => `Ik kon geen uitnodiging vinden van ${name}.`;
export const AYLA_ACTION_INVITATION_ANSWERED = (employer: string, accepted: boolean) =>
  accepted ? `Ik heb ${employer} laten weten dat je komt.` : `Ik heb ${employer} laten weten dat je niet kunt.`;
export const AYLA_ACTION_INVITATION_NOT_ACCEPTED = 'Zeg eerst dat je komt, dan zet ik het gesprek in je agenda.';
export const AYLA_ACTION_EDIT_OPENED = 'Het formulier staat open met de wijziging erin. Kijk het na en bewaar het zelf.';
export const AYLA_ACTION_NO_PROJECT_HERE = 'Dit gesprek hoort niet bij een project. Zeg in welk project het moet.';
export const AYLA_ACTION_ADDED_SOURCE = (title: string) => `${title} is nu een bron van het project. Ik mag het bekijken en gebruiken.`;
export const AYLA_ACTION_NO_CHAT_FILE = 'Ik zie geen bestand in dit gesprek. Stuur de foto of het bestand eerst hier.';
export const AYLA_ACTION_ATTACHED = (title: string) => `Ik heb het bestand bij ${title} gezet.`;
export const AYLA_ACTION_NO_FILES = (title: string) => `Bij ${title} staan geen bestanden om in te kijken.`;
export const AYLA_ACTION_FILES_UNREADABLE = (title: string) => `Ik kon de bestanden van ${title} nu niet lezen.`;
export const AYLA_ACTION_READS_FILES = (title: string) => `Ik kijk in de bestanden van ${title}.`;
export const AYLA_ACTION_NO_MAILBOX = 'Er is nog geen e-mail gekoppeld. Dat doe je bij Meldingen, met de knop E-mail.';
export const AYLA_ACTION_NO_MAIL = (words: string) =>
  words ? `Ik kon geen mail vinden van of over ${words}.` : 'Ik weet niet welke mail je bedoelt. Noem de naam of het onderwerp.';
export const AYLA_ACTION_MAIL_OPENED = 'De mail staat klaar. Lees hem na en verstuur hem zelf.';
export const AYLA_ACTION_BAD_DATE = 'Die datum kon ik niet lezen. Zeg de dag nog eens, bijvoorbeeld 3 december.';
export const AYLA_ACTION_VERIFY_OPENED = 'Het formulier staat open. Kies zelf wie het verifieert en verstuur het zelf.';
export const AYLA_ACTION_DELETED_CHAT = 'Ik heb het gesprek verwijderd.';
export const AYLA_ACTION_DELETED_EVIDENCE = (title: string) => `Ik heb ${title} uit je kluis verwijderd.`;
export const AYLA_ACTION_DELETED_PLAN = (name: string) => `Ik heb je plan ${name} verwijderd.`;
export const AYLA_ACTION_DELETED_STEP = (title: string) => `Ik heb de stap ${title} uit je plan gehaald.`;
export const AYLA_ACTION_FORGOT_ALL = 'Ik heb alles vergeten wat ik over je onthield.';
export const AYLA_ACTION_SIGNS_OUT = 'Ik log je uit.';
export const AYLA_ACTION_ALLOWED = (title: string) => `Ik mag ${title} nu bekijken en gebruiken.`;

/** What you say after "Kies zelf": the items are sent along, these words say what they are for. */
export const AYLA_CHOOSE_CHOICE_ID = 'choose';
export const AYLA_USE_CHOSEN = (count: number) => (count === 1 ? 'Gebruik het item dat ik koos.' : `Gebruik de ${count} gegevens die ik koos.`);

// The appointment card under her answer: the web's way of putting something in your calendar.
export const AYLA_CALENDAR_TITLE = 'Voor je agenda';
export const AYLA_CALENDAR_DOWNLOAD = 'Zet in je agenda';
export const AYLA_CALENDAR_HINT = 'Je krijgt een agendabestand (.ics). Open het om de afspraak met een herinnering in je eigen agenda te bewaren. PAVE zet zelf niets in je agenda.';
export const AYLA_CALENDAR_REPEATS = { daily: 'Elke dag', weekly: 'Elke week', monthly: 'Elke maand' } as const;

/** "Donderdag 3 december 2026" or "donderdag 3 december 2026 om 14:30", as the card says it. */
export function calendarMomentText(moment: CalendarMoment, locale = paveLocale()) {
  const date = new Date(moment.year, moment.month - 1, moment.day, moment.time?.hour ?? 12, moment.time?.minute ?? 0);
  const day = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  const time = moment.time ? `${String(moment.time.hour).padStart(2, '0')}:${String(moment.time.minute).padStart(2, '0')}` : null;
  const text = time ? paveFormat('%@ om %@', day, time) : day;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Donker aanzetten", "Map Stages openen": one action as a step. */
export function aylaActionTitle(action: AylaAppAction): string {
  const target = action.target ?? '';
  const value = action.value ?? '';
  const isOff = actionIsOn(action) === false;
  const onOff = isOff ? 'uitzetten' : 'aanzetten';
  switch (action.do) {
    case 'openSettingsPage': return 'Instellingen openen';
    case 'openMemory': return 'Openen wat Ayla onthoudt';
    case 'openSavedVacancies': return 'Bewaarde vacatures openen';
    case 'openNotifications': return 'Meldingen openen';
    case 'openApplications': return 'Sollicitaties openen';
    case 'openApplication': return `Sollicitatie ${target} openen`;
    case 'showShares': return 'Laten zien wat je deelt';
    case 'openProject': return `Project ${target} openen`;
    case 'openFolder': return `Map ${target} openen`;
    case 'openEvidence': return `${target} openen`;
    case 'newChat': return 'Nieuwe chat starten';
    case 'openChat': return `Chat over ${target} openen`;
    case 'renameChat': return `Chat ${value} noemen`;
    case 'pinChat': return isOff ? 'Chat losmaken' : 'Chat vastzetten';
    case 'archiveChat': return 'Chat archiveren';
    case 'setChatExpiry': return 'Verval van deze chat instellen';
    case 'setTheme': return 'Thema veranderen';
    case 'setTextSize': return 'Tekstgrootte aanpassen';
    case 'setDisplayMode':
      return value.toLowerCase() === 'dark' ? 'Donker aanzetten' : value.toLowerCase() === 'light' ? 'Licht aanzetten' : 'Licht of donker laten volgen';
    case 'setVaultLayout': return value.toLowerCase() === 'list' ? 'Kluis als lijst tonen' : 'Kluis als raster tonen';
    case 'setFontStyle': return 'Lettertype veranderen';
    case 'setLanguage': return 'Taal veranderen';
    case 'setVoiceText': return `Tekst bij praten ${onOff}`;
    case 'setAnimations': return `Animaties ${onOff}`;
    case 'setMemory': return `Onthouden ${onOff}`;
    case 'createFolder': return `Map ${value} maken`;
    case 'moveToFolder': return `${target} in de map ${value} zetten`;
    case 'archiveEvidence': return `${target} archiveren`;
    case 'restoreEvidence': return `${target} terugzetten`;
    case 'allowAyla': return isOff ? `Toegang tot ${target} uitzetten` : `Toegang tot ${target} aanzetten`;
    case 'requestVerification': return `Formulier openen om ${target} te laten verifiëren`;
    case 'addSkill': return `${value} bij ${target} zetten`;
    case 'openPlan': return `Plan ${target} openen`;
    case 'workOnPlan': return `Verder met plan ${target}`;
    case 'addPlanStep': return `Stap ${value} toevoegen`;
    case 'markPlanStep': return value === 'done' ? `Stap ${target} afronden` : `Stap ${target} bijwerken`;
    case 'renamePlanStep': return `Stap ${target} hernoemen`;
    case 'describePlanStep': return `Omschrijving van stap ${target} aanpassen`;
    case 'linkPlanToProject': return value.toLowerCase() === 'none' ? `Plan ${target} losmaken van het project` : `Plan ${target} aan project ${value} koppelen`;
    case 'addToCalendar': return `Agendabestand klaarzetten voor ${target}`;
    case 'back': return 'Een stap terug';
    case 'close': return 'Sluiten';
    case 'openVacancy': return 'Vacature openen';
    case 'saveVacancy': return 'Vacature bewaren';
    case 'makeVacancyPlan': return 'Plan voor de vacature maken';
    case 'startPractice': return target ? `Oefengesprek voor ${target} starten` : 'Oefengesprek starten';
    case 'setApplicationStatus': return `Status van ${target} bijwerken`;
    case 'shareWith': return `Delen met ${value} klaarzetten`;
    case 'stopSharing': return `Delen met ${value} openen`;
    case 'makeSelection': return `Selectie ${value} klaarzetten`;
    case 'answerInvitation': return actionIsOn(action) === false || value.toLowerCase() === 'no' ? `${target} laten weten dat je niet kunt` : `${target} laten weten dat je komt`;
    case 'addTalkToCalendar': return `Agendabestand klaarzetten voor het gesprek bij ${target}`;
    case 'editEvidence': return `Formulier openen om ${target} aan te passen`;
    case 'readEvidence': return `In de bestanden van ${target} kijken`;
    case 'attachToEvidence': return `Bestand bij ${target} zetten`;
    case 'addProjectSource': return `${target} als bron van het project toevoegen`;
    case 'linkEvidenceToStep': return `${value} aan stap ${target} koppelen`;
    case 'setStepDue': return ['none', 'geen'].includes(value.toLowerCase()) ? `Deadline van stap ${target} weghalen` : `Deadline voor stap ${target} zetten`;
    case 'moveStep': return `Stap ${target} verplaatsen`;
    case 'openMail': return target ? `Mail van ${target} openen` : 'Mail openen';
    case 'writeMail': return 'Nieuwe mail klaarzetten';
    case 'deleteChat': return 'Chat verwijderen';
    case 'deleteEvidence': return `${target} verwijderen`;
    case 'removePlanStep': return `Stap ${target} weghalen`;
    case 'deletePlan': return `Plan ${target} verwijderen`;
    case 'signOut': return 'Uitloggen';
    case 'forgetAll': return 'Alles vergeten';
    default: return 'Iets in de app doen';
  }
}

/** What she says once you said Ja to something that asks first. */
export function aylaActionsDone(actions: AylaAppAction[]): string {
  const words = actions
    .filter((action) => action.confirm)
    .map((action) => {
      switch (action.do) {
        case 'deleteChat': return AYLA_ACTION_DELETED_CHAT;
        case 'deleteEvidence': return AYLA_ACTION_DELETED_EVIDENCE(action.target ?? 'het');
        case 'deletePlan': return AYLA_ACTION_DELETED_PLAN(action.target ?? '');
        case 'removePlanStep': return AYLA_ACTION_DELETED_STEP(action.target ?? '');
        case 'forgetAll': return AYLA_ACTION_FORGOT_ALL;
        case 'signOut': return AYLA_ACTION_SIGNS_OUT;
        case 'allowAyla': return AYLA_ACTION_ALLOWED(action.target ?? 'het');
        case 'answerInvitation': return AYLA_ACTION_INVITATION_ANSWERED(action.target ?? 'de werkgever', actionIsOn(action) === true || action.value?.toLowerCase() === 'yes');
        case 'addProjectSource': return AYLA_ACTION_ADDED_SOURCE(action.target ?? 'Het');
        case 'attachToEvidence': return AYLA_ACTION_ATTACHED(action.target ?? 'het bewijs');
        case 'readEvidence': return AYLA_ACTION_READS_FILES(action.target ?? '');
        default: return AYLA_ACTION_DONE;
      }
    });
  return words.length ? words.join(' ') : AYLA_ACTION_DONE;
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** "2 dingen gedaan", and with one step that failed, which one, so you know what to try again. */
export function aylaActionsSummary(done: number, failed: number, failedStep?: string): string {
  const did = done === 1 ? '1 ding gedaan' : `${done} dingen gedaan`;
  if (failed <= 0) return did;
  if (failed === 1 && failedStep) return done === 0 ? `${failedStep} lukte niet` : `${did}, ${lowerFirst(failedStep)} lukte niet`;
  if (done === 0) return failed === 1 ? 'Dat lukte niet' : `${failed} dingen lukten niet`;
  return `${did}, ${failed} niet gelukt`;
}

// The concept card for evidence built up in the chat (iOS AylaEvidenceConceptCard), with the web's two choices.
export const AYLA_CONCEPT_TITLE = 'Bewijs in opbouw';
export const AYLA_CONCEPT_READY = 'Bewijs';
export const AYLA_CONCEPT_ADDED = 'Toegevoegd aan je kluis';
export const AYLA_CONCEPT_HINT = 'Vertel verder en Ayla vult het aan.';
export const AYLA_CONCEPT_UNKNOWN = 'nog niet bekend';
export const AYLA_CONCEPT_FILES = 'Bestanden hierbij';
export const AYLA_CONCEPT_ROWS = {
  kind: 'Soort',
  title: 'Titel',
  organisation: 'Organisatie',
  period: 'Periode',
  description: 'Beschrijving',
  skills: 'Vaardigheden',
} as const;
