import type {
  ApplyCoverageState,
  ApplyDeadlineDistance,
  ApplyDocument,
  ApplyPalette,
  ApplyPrepStep,
  ApplyReason,
  ApplyRewrite,
  ApplySectionKind,
  ApplyStatus,
  ApplyTemplate,
  ApplyTemplateStyle,
  ApplyTimelineKind,
  ApplyVacancy,
} from '~/types/apply';

// The words of making a CV and a letter for a vacancy and of keeping track of an application (iOS ApplyMessages).
// Kept in docs/ui-teksten.md under "Cv en motivatiebrief" and "Sollicitaties (web)".

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(paveLocale(), options);

export const APPLY_APPLICATIONS_TITLE = 'Sollicitaties';
export const APPLY_HUB_TITLE = 'Mijn sollicitatie';
export const APPLY_LOADING = 'Je sollicitaties worden geladen…';
export const APPLY_LOAD_FAILED = 'Je sollicitaties konden niet worden geladen.';
export const APPLY_NOT_AVAILABLE = 'Sollicitaties zijn hier nog niet beschikbaar.';
export const APPLY_SAVE_FAILED = 'Je wijziging kon niet worden bewaard. Controleer je verbinding; we proberen het opnieuw zodra je verder typt.';
export const APPLY_RETRY = 'Opnieuw proberen';
export const APPLY_NOT_FOUND_TITLE = 'Deze sollicitatie is er niet meer';
export const APPLY_NOT_FOUND = 'Ze is verwijderd, of hoort bij een ander account.';
export const APPLY_OPEN_FAILED = 'Je kluis kon niet worden geladen, dus je cv zou leeg blijven. Probeer het zo opnieuw.';
export const APPLY_SOMETHING_WRONG = 'Dat lukte niet';

export function applyTitle(vacancy: ApplyVacancy) {
  return `Solliciteren bij ${vacancy.company}`;
}
export const APPLY_CV = 'Cv';
export const APPLY_LETTER = 'Motivatiebrief';
export const APPLY_LETTER_SHORT = 'Brief';
export const APPLY_CLOSE = 'Sluiten';
export const APPLY_DOWNLOAD_CV = 'Cv als pdf';
export const APPLY_DOWNLOAD_LETTER = 'Brief als pdf';
export const APPLY_DOWNLOAD_HINT = 'Kies in het afdrukvenster "Opslaan als pdf".';
export const APPLY_TEMPLATES_TITLE = 'Sjabloon';
export const APPLY_DESIGN = 'Ontwerp';
export const APPLY_CONTENT = 'Inhoud';
export const APPLY_COLOR = 'Kleur';
export const APPLY_PHOTO = 'Profielfoto tonen';
export const APPLY_PHOTO_MISSING = 'Voeg een profielfoto toe bij Instellingen › Account om hem hier te tonen.';
export const APPLY_SECTIONS = 'Onderdelen';
export const APPLY_CLICK_TO_EDIT = 'Klik op een onderdeel om het aan te passen.';
export const APPLY_MOVE_UP = 'Omhoog';
export const APPLY_MOVE_DOWN = 'Omlaag';

// Choosing a design
export function applyPageOf(number: number, count: number) {
  return `Pagina ${number} van ${count}`;
}
export function applyPagesNote(count: number, document: ApplyDocument) {
  return document === 'cv'
    ? `Je cv is ${count} pagina's. Eén pagina leest het prettigst.`
    : `Je brief is ${count} pagina's. Een brief past het best op één pagina.`;
}
export const APPLY_CHOOSE_DESIGN = 'Kies een ontwerp';
export function applyChooseDesignHint(vacancy: ApplyVacancy) {
  return `Voor ${vacancy.title} bij ${vacancy.company}. Al ingevuld met jouw gegevens; wisselen kan later altijd.`;
}
export const APPLY_ALL_DESIGNS = 'Alle';
export const APPLY_WITH_PHOTO = 'Met foto';
export const APPLY_TEMPLATE_NAMES: Record<ApplyTemplate, string> = {
  plain: 'Helder',
  frame: 'Kader',
  line: 'Lijn',
  sage: 'Salie',
  night: 'Nacht',
  column: 'Zuil',
  block: 'Tegel',
  coral: 'Koraal',
  halo: 'Kring',
  tilt: 'Schuin',
};
export function applyUseDesign(template: ApplyTemplate) {
  return `Gebruik ${APPLY_TEMPLATE_NAMES[template]}`;
}
export const APPLY_STYLE_NAMES: Record<ApplyTemplateStyle, string> = {
  business: 'Zakelijk',
  creative: 'Creatief',
  minimal: 'Minimalistisch',
  elegant: 'Elegant',
};
export const APPLY_PALETTE_NAMES: Record<ApplyPalette, string> = {
  pave: 'PAVE',
  sage: 'Salie',
  ocean: 'Oceaan',
  teal: 'Petrol',
  night: 'Nacht',
  coral: 'Koraal',
  rose: 'Roos',
  lavender: 'Lavendel',
  mono: 'Zwart-wit',
};
export const APPLY_AYLA_FILLS = 'Ayla vult het in';
export const APPLY_FILL_YOURSELF = 'Zelf invullen';
export const APPLY_OTHER_DESIGN = 'Ander ontwerp kiezen';
/** The steps of a new application on web; sharing with the employer is done from Profiel. */
export const APPLY_STEPS = ['Ontwerp', 'Inhoud', 'Schrijven'];
export function applyWritingStep(vacancy: ApplyVacancy) {
  return `${applyTitle(vacancy)} · stap 3 van 3: schrijven`;
}

// My application
export const APPLY_STATUS_NAMES: Record<ApplyStatus, string> = {
  concept: 'Concept',
  sent: 'Verstuurd',
  interview: 'Gesprek',
  offer: 'Aanbod',
  rejected: 'Afgewezen',
};
export const APPLY_STATUS_LABEL = 'Status';
export const APPLY_STATUS_HINT = 'Dit houd je zelf bij. PAVE stuurt niets naar het bedrijf.';
export const APPLY_DEADLINE = 'Deadline';
export const APPLY_DEADLINE_CLEAR = 'Deadline weghalen';
export const APPLY_NOTE = 'Notitie';
export const APPLY_NOTE_PROMPT = 'Bijvoorbeeld: contactpersoon of wat je nog wilt doen';
export const APPLY_YOUR_DOCUMENTS = 'Je cv en brief';
export function applyLastChanged(date: Date) {
  return `Laatst gewijzigd op ${format({ day: 'numeric', month: 'long', year: 'numeric' }).format(date)}`;
}
export const APPLY_NEXT_STEPS = 'Volgende stappen';
export const APPLY_WHAT_CAN_I_DO = 'Wat kan ik doen?';
export const APPLY_PRACTICE = 'Oefen het gesprek';
export const applyShareTitle = (company: string) => `Delen met ${company}`;
export const applyShareHint = (company: string) => `Je kiest zelf wat ${company} ziet en hoe lang. Je kunt het altijd pauzeren of intrekken.`;
export const APPLY_SHARE = 'Delen';
export const APPLY_SHARE_APPLICATION = 'Deel je sollicitatie';
export const APPLY_SHARE_AGAIN = 'Nog een keer delen';
export const APPLY_MARK_SENT_QUESTION = 'Zet je sollicitatie op Verstuurd?';
export const applyMarkSentHint = (company: string) => `Je hebt gedeeld met ${company}. Dit houd je zelf bij; PAVE stuurt niets naar het bedrijf.`;
export const APPLY_MARK_SENT = 'Op Verstuurd zetten';
export const APPLY_NOT_NOW = 'Niet nu';
export function applySharedLooks(count: number) {
  if (count === 0) return 'Gedeeld, nog niet bekeken';
  return count === 1 ? 'Gedeeld, 1 keer bekeken' : `Gedeeld, ${count} keer bekeken`;
}
export function applyStillMissing(count: number) {
  return count === 1 ? '1 eis staat nog niet op je cv' : `${count} eisen staan nog niet op je cv`;
}
export const APPLY_ALL_COVERED = 'Alles wat de vacature vraagt staat op je cv.';
export const APPLY_EDIT_CV = 'Cv bewerken';
export const APPLY_EDIT_LETTER = 'Brief bewerken';
export const APPLY_TIMELINE = 'Tijdlijn';
export const APPLY_TIMELINE_AHEAD = 'Komt eraan';
export function applyTimelineAll(count: number) {
  return `Toon alles (${count})`;
}
export function applyTimelineLine(what: ApplyTimelineKind) {
  switch (what.kind) {
    case 'status':
      return `Op ${APPLY_STATUS_NAMES[what.status]} gezet`;
    case 'invited':
      return 'Uitnodiging voor een kennismaking';
    case 'talk':
      return 'Kennismakingsgesprek';
    case 'deadline':
      return 'Deadline om te versturen';
    case 'shared':
      return `Gedeeld met ${what.recipient}`;
    case 'looked':
      return what.downloaded ? `${what.by ?? 'Iemand'} heeft je cv of brief gedownload` : `${what.by ?? 'Iemand'} heeft je sollicitatie bekeken`;
    case 'stoppedSharing':
      return `Delen met ${what.recipient} gestopt`;
  }
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function applyTimelineDate(date: Date, isAhead: boolean, now = new Date()) {
  const time = format({ hour: '2-digit', minute: '2-digit' }).format(date);
  const shifted = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  if (sameDay(date, now)) return `Vandaag ${time}`;
  if (sameDay(date, shifted(-1))) return `Gisteren ${time}`;
  if (sameDay(date, shifted(1))) return `Morgen ${time}`;
  return isAhead
    ? format({ weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
    : format({ day: 'numeric', month: 'short' }).format(date);
}
export const APPLY_BACK_TO_APPLICATION = 'Terug naar je sollicitatie';
export const APPLY_BACK_TO_APPLICATIONS = 'Terug naar Sollicitaties';
export const APPLY_SAVED = 'Bewaard in je account';
export const APPLY_SAVING = 'Bewaren…';

// The demo invitation after applying
export const APPLY_FROM_EMPLOYERS = 'Van werkgevers';
export const APPLY_INVITATION_TITLE = 'Uitnodiging kennismaking';
export function applyInvitationText(vacancy: ApplyVacancy) {
  return `${vacancy.company} wil je graag spreken over ${vacancy.title}. Kies een moment dat je uitkomt.`;
}
export const APPLY_INVITATION_DEMO_NOTE = 'Dit bericht is nagespeeld: er is geen echte werkgever bij betrokken.';
export const APPLY_DEMO = 'Demo';
export function applySlot(date: Date) {
  return format({ weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(date);
}
export function applyTalkPlanned(date: Date) {
  return `Je gesprek is op ${applySlot(date)}`;
}
export const APPLY_TO_CALENDAR = 'Zet in je agenda';
export function applyTalkCalendarTitle(vacancy: ApplyVacancy) {
  return `Kennismaking ${vacancy.company}`;
}
export const APPLY_TALK_CALENDAR_NOTES = 'Kennismakingsgesprek, gepland in PAVE. Neem je cv mee.';
export const APPLY_PREP_TITLE = 'Voorbereiden';
export function applyPrep(step: ApplyPrepStep, vacancy: ApplyVacancy) {
  switch (step) {
    case 'rereadVacancy':
      return 'Lees de vacature nog eens door';
    case 'readAboutCompany':
      return `Lees wat er over ${vacancy.company} bekend is`;
    case 'practise':
      return 'Oefen het gesprek met Ayla';
    case 'questions':
      return 'Bedenk twee vragen voor hen';
    case 'route':
      return 'Plan je reis of test je videoverbinding';
  }
}
export function applyPrepCount(done: number, total: number) {
  return `${done} van ${total} gedaan`;
}
export const APPLY_STOP_QUESTION = 'Stoppen met deze sollicitatie?';
export const APPLY_STOP_HINT = 'Je gekozen ontwerp en inhoud worden niet bewaard.';
export const APPLY_STOP = 'Stoppen';
export const APPLY_GO_ON = 'Doorgaan';
export function applyDeadlineText(distance: ApplyDeadlineDistance) {
  switch (distance.kind) {
    case 'overdue':
      return distance.days === 1 ? 'Verlopen, 1 dag geleden' : `Verlopen, ${distance.days} dagen geleden`;
    case 'today':
      return 'Vandaag';
    case 'upcoming':
      return distance.days === 1 ? 'Morgen' : `Over ${distance.days} dagen`;
  }
}
export const APPLY_FOUND_DEADLINE = 'In de vacature staat een sluitingsdatum';
export function applyUseDeadline(date: Date) {
  return `Gebruik ${format({ day: 'numeric', month: 'long' }).format(date)} als deadline`;
}
export function applyCalendarTitle(vacancy: ApplyVacancy) {
  return `Deadline sollicitatie ${vacancy.title} bij ${vacancy.company}`;
}
export const APPLY_CALENDAR_NOTES = 'Bijgehouden in PAVE.';

// The applications
export const APPLY_EMPTY_TITLE = 'Nog geen sollicitaties';
export const APPLY_EMPTY = 'Open een vacature en kies Cv en brief maken, of maak er zelf een. Hier houd je bij hoe het ermee staat.';
export function applyLetterSubject(vacancy: ApplyVacancy, isOpen: boolean) {
  return isOpen ? 'Betreft: open sollicitatie' : `Betreft: sollicitatie ${vacancy.title}`;
}
export const APPLY_NEW = 'Nieuwe sollicitatie';
export const APPLY_SOURCE_ALL = 'Alles';
export const APPLY_SOURCE_NAMES = { ayla: 'Ayla', own: 'Zelf' } as const;
export const APPLY_SOURCE_FILTER = 'Toon sollicitaties van';
export const APPLY_THE_VACANCY = 'De vacature';
export const APPLY_OPEN_VACANCY = 'Bekijk de vacature';
export const APPLY_SHOW_MORE = 'Lees meer';
export const APPLY_SHOW_LESS = 'Minder';
export const APPLY_DELETE = 'Verwijder sollicitatie';
export function applyDeleteQuestion(company: string) {
  return `Sollicitatie bij ${company} verwijderen?`;
}
export const APPLY_DELETE_HINT = 'Je cv, brief en wat je bijhield gaan weg uit je account, ook op je iPhone. Wat je al deelde, beheer je bij Profiel.';
export const APPLY_DELETE_FAILED = 'Verwijderen lukte niet. Probeer het zo opnieuw.';
export function applyMenuLabel(vacancy: ApplyVacancy) {
  return `Meer bij ${vacancy.title} bij ${vacancy.company}`;
}
export const APPLY_NEW_INTRO = 'Voor een vacature die je zelf vond, of een open sollicitatie bij een bedrijf. Daarna kies je een ontwerp voor je cv en brief.';
export const APPLY_OWN_COMPANY = 'Bedrijf';
export const APPLY_OWN_COMPANY_PROMPT = 'Bijvoorbeeld Albert Heijn';
export const APPLY_OWN_COMPANY_MISSING = 'Vul het bedrijf in.';
export const APPLY_OWN_TITLE = 'Functie';
export const APPLY_OWN_TITLE_PROMPT = 'Leeg laten voor een open sollicitatie';
export const APPLY_OWN_CITY = 'Plaats';
export const APPLY_OWN_CITY_PROMPT = 'Bijvoorbeeld Eindhoven';
export const APPLY_OWN_LINK = 'Link naar de vacature';
export const APPLY_OWN_LINK_PROMPT = 'Bijvoorbeeld werkenbij.ah.nl/…';
export const APPLY_OWN_LINK_BAD = 'Dit lijkt geen link. Controleer hem of laat het veld leeg.';
export const APPLY_OWN_TEXT = 'Tekst van de vacature';
export const APPLY_OWN_TEXT_PROMPT = 'Plak hier de vacature, dan kan Ayla je brief erop afstemmen';
export const APPLY_OWN_TEXT_NOTE = 'Alleen voor jouw cv en brief. PAVE stuurt niets naar het bedrijf.';
export const APPLY_OWN_START = 'Maak cv en brief';
export const APPLY_OPEN_APPLICATION_TITLE = 'Open sollicitatie';
export function applyStatusCount(status: ApplyStatus, count: number) {
  return `${APPLY_STATUS_NAMES[status]} · ${count}`;
}
export function applyChangedOn(date: Date) {
  return `Gewijzigd op ${format({ day: 'numeric', month: 'short' }).format(date)}`;
}

// What goes in
export const APPLY_WHAT_GOES_IN = 'Wat komt erin?';
export function applyWhatGoesInHint(vacancy: ApplyVacancy) {
  return `Ayla's voorstel voor ${vacancy.title} bij ${vacancy.company}. Zet aan of uit wat je wilt laten zien.`;
}
export const APPLY_WHAT_GOES_IN_EDITOR = 'Zet aan of uit wat op je cv staat.';
export const APPLY_FITS_ONE_PAGE = 'Past op 1 pagina';
export function applyPageCount(count: number) {
  return `${count} pagina's`;
}
export const APPLY_MAKE_IT_FIT = 'Maak passend op 1 pagina';
export const APPLY_BACK_TO_PROPOSAL = "Terug naar Ayla's voorstel";
export const APPLY_PROPOSING = 'Ayla maakt een voorstel…';
export const APPLY_AYLA_MAY_NOT_SEE = 'Ayla mag dit niet bekijken en schrijft er niet over';
export function applyReason(reason: ApplyReason) {
  switch (reason.kind) {
    case 'fits':
      return `Past bij ${reason.skills.join(' en ')}`;
    case 'current':
      return 'Loopt nog';
    case 'recent':
      return 'Recent';
    case 'education':
      return 'Hoort op elk cv';
    case 'oldAndUnrelated':
      return 'Lang geleden en past minder bij deze vacature';
    case 'forOnePage':
      return 'Uit, zodat je cv op 1 pagina past';
  }
}
export const APPLY_VERIFIED_WORD = 'geverifieerd';
export const APPLY_VERIFIED_NOTE = 'In PAVE geverifieerd door de organisatie zelf.';
export const APPLY_SHOW_VERIFIED = 'Vinkje bij geverifieerd bewijs';
export const APPLY_SHOW_VERIFIED_HINT =
  'Op je cv staat een vinkje bij bewijs dat door de organisatie is geverifieerd. Pas je de titel, organisatie of periode aan, dan vervalt het vinkje.';
export const APPLY_NOTHING_VERIFIED = 'Er staat nog geen geverifieerd bewijs op je cv.';

// What the vacancy asks for
export const APPLY_ASKED = 'Wat de vacature vraagt';
export function applyAskedSummary(covered: number, count: number, available: number) {
  const base = `${covered} van de ${count} staan op je cv`;
  return available === 0 ? base : `${base}, ${available} kun je aanzetten`;
}
export function applyCoverage(state: ApplyCoverageState) {
  switch (state.kind) {
    case 'shown':
      return state.titles.length > 1 ? `Staat op je cv bij ${state.titles[0]} en ${state.titles.length - 1} andere` : `Staat op je cv bij ${state.titles[0] ?? ''}`;
    case 'named':
      return 'Staat bij je vaardigheden, zonder bewijs erachter';
    case 'available':
      return 'Staat in je kluis, maar niet op je cv';
    case 'missing':
      return 'Staat nog niet in je kluis';
  }
}
export const APPLY_TURN_ON = 'Zet aan';
export const APPLY_FOCUS = 'Waar wil je de nadruk op leggen?';
export const APPLY_FOCUS_HINT = 'Hoeft niet. Ayla legt hier de nadruk op in je profiel en brief, voor zover je bewijs dat laat zien.';
export const APPLY_FOCUS_PROMPT = 'Bijvoorbeeld: samenwerken met klanten';

export const APPLY_SECTION_NAMES: Record<ApplySectionKind, string> = {
  experience: 'Werkervaring',
  education: 'Opleiding',
  certificates: 'Certificaten',
  projects: 'Projecten',
};
export const APPLY_PROFILE_HEADING = 'Profiel';
export const APPLY_PROFILE_HINT = 'Schrijf hier in 2 of 3 zinnen wie je bent en wat je zoekt.';
export function applyParagraphHint(index: number) {
  if (index === 0) return 'Waarom deze vacature en dit bedrijf?';
  if (index === 1) return 'Wat breng je mee? Noem een voorbeeld uit je kluis.';
  return 'Sluit af en nodig uit tot een gesprek.';
}
export const APPLY_SKILLS_HEADING = 'Vaardigheden';
export const APPLY_CONTACT_HEADING = 'Contact';

// The plain letter made from the vault
export const APPLY_CLOSING = 'Met vriendelijke groet,';
export function applySalutation(vacancy: ApplyVacancy) {
  return `Beste team van ${vacancy.company},`;
}
export function applyLetterLines(vacancy: ApplyVacancy, isOpen: boolean) {
  return {
    opening: isOpen
      ? `Graag stel ik mij voor bij ${vacancy.company}. Ik ben benieuwd of er bij jullie een plek is waar ik kan bijdragen.`
      : `Met veel interesse las ik de vacature ${vacancy.title} bij ${vacancy.company}. Graag stel ik mij voor.`,
    about(title: string, organisation: string | null, skills: string[]) {
      const place = organisation ? ` bij ${organisation}` : '';
      const what = skills.length ? ` Ik werkte daar met ${skills.join(', ')}.` : '';
      return `${title}${place}: hier deed ik ervaring op die ${isOpen ? 'ik graag bij jullie inzet' : 'past bij deze functie'}.${what}`;
    },
    ending: `Ik vertel graag in een gesprek meer over wat ik kan betekenen voor ${vacancy.company}.`,
  };
}

// Editing
export const APPLY_PERSONAL = 'Gegevens';
export const APPLY_NAME = 'Naam';
export const APPLY_HEADLINE = 'Regel onder je naam';
export const APPLY_HEADLINE_HINT = 'Bijvoorbeeld: Student HBO-ICT';
export const APPLY_EMAIL = 'E-mail';
export const APPLY_PHONE = 'Telefoon';
export const APPLY_CITY = 'Woonplaats';
export const APPLY_ENTRY_TITLE = 'Titel';
export const APPLY_ENTRY_ORGANISATION = 'Organisatie';
export const APPLY_ENTRY_PERIOD = 'Periode';
export const APPLY_ENTRY_DESCRIPTION = 'Beschrijving';
export const APPLY_SHOW_ON_CV = 'Tonen op je cv';
export const APPLY_SKILLS_HINT = 'Eén vaardigheid per regel. Die uit de vacature staan bovenaan.';
export const APPLY_SALUTATION = 'Aanhef';
export const APPLY_CLOSING_LINE = 'Afsluiting';
export const APPLY_SIGNATURE = 'Ondertekening';
export const APPLY_PARAGRAPH = 'Alinea';
export const APPLY_ADD_PARAGRAPH = 'Alinea toevoegen';
export const APPLY_REMOVE_PARAGRAPH = 'Alinea verwijderen';
export const APPLY_REMOVE_PARAGRAPH_QUESTION = 'Deze alinea verwijderen?';
export const APPLY_CANCEL = 'Annuleer';
export const APPLY_DONE = 'Klaar';
export const APPLY_FROM_VAULT = 'Uit je kluis';
export const APPLY_TYPED_BY_HAND = 'Zelf toegevoegd';
export function applyBlockLabel(name: string) {
  return `${name} aanpassen`;
}

// Practice interviews kept with the application
export const APPLY_PRACTICE_REPORTS = 'Oefengesprekken';
export const APPLY_PRACTICE_REPORT_TITLE = 'Verslag van je oefengesprek';
export function applyPracticeDate(date: Date) {
  return format({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(date);
}
export const APPLY_PRACTICE_STRENGTHS = 'Wat goed ging';
export const APPLY_PRACTICE_IMPROVE = 'Wat beter kan';
export const APPLY_PRACTICE_EXAMPLES = 'Zo kun je het zeggen';

// Ayla
export const APPLY_AYLA_WRITES = 'Ayla schrijft mee';
export const APPLY_AYLA_PROFILE = 'Laat Ayla je profiel schrijven';
export const APPLY_AYLA_LETTER = 'Laat Ayla de brief schrijven';
export const APPLY_AYLA_WRITING = 'Ayla schrijft…';
export function applyAylaAsks(count: number) {
  return count === 1 ? 'Ayla heeft 1 vraag' : `Ayla heeft ${count} vragen`;
}
export const APPLY_QUESTIONS_TITLE = 'Vragen van Ayla';
export const APPLY_QUESTIONS_HINT = 'Je antwoord komt in dat onderdeel van je cv. Ayla gebruikt alleen wat je hier schrijft en wat ze al mocht bekijken.';
export function applyQuestionAbout(title: string) {
  return `Bij ${title}`;
}
export const APPLY_ANSWER_PROMPT = 'Je antwoord, in één zin';
export const APPLY_WORK_IN = 'Verwerk in je cv';
export const APPLY_SKIP = 'Sla over';
export const APPLY_WORKED_IN = 'Verwerkt in je cv';
export const APPLY_KEEP_IN_VAULT = 'Bewaar ook in je kluis';
export const APPLY_KEPT_IN_VAULT = 'Bewaard in je kluis';
export const APPLY_KEEP_HINT = 'Je antwoord komt bij de beschrijving van dit bewijsstuk.';
export const APPLY_KEEP_VERIFIED_HINT = 'Dit bewijsstuk is geverifieerd. Als je het aanvult, moet het opnieuw geverifieerd worden en vervalt het vinkje op je cv.';
export const APPLY_KEEP_FAILED = 'Het bewaren in je kluis lukte niet. Probeer het zo opnieuw.';
export const APPLY_NO_QUESTIONS = 'Ayla heeft nu geen vragen.';
export const APPLY_AYLA_UNAVAILABLE = 'Ayla is nu niet bereikbaar. Je kunt alles zelf invullen.';
export const APPLY_ASK_ON = 'Laat Ayla doorvragen';
export const APPLY_ASKING = 'Ayla leest je cv…';
export const APPLY_AYLA_FAILED = 'Ayla kon nu niet schrijven. Probeer het zo opnieuw.';
export const APPLY_AYLA_FILL_FAILED = 'Ayla kon nu niet schrijven. Wat uit je kluis komt, staat er al; de teksten kun je zelf invullen of je vraagt het Ayla zo opnieuw.';
// Ayla may see none of the evidence on the CV: she asks, as in the chat, instead of writing generally right away.
export const APPLY_VAULT_QUESTION = 'Mag ik in je kluis kijken om je cv en brief te schrijven?';
export const APPLY_VAULT_YES = 'Ja';
export const APPLY_VAULT_CHOOSE = 'Kies zelf';
export const APPLY_VAULT_NO = 'Nee';
export const APPLY_VAULT_ALLOWED = (count: number) => (count === 1 ? 'Dank je. Ik gebruik het bewijsstuk op je cv.' : `Dank je. Ik gebruik de ${count} bewijsstukken op je cv.`);
export const APPLY_VAULT_DECLINED = 'Prima, dan kijk ik niet in je kluis en schrijf ik algemeen.';
export const APPLY_VAULT_FAILED = 'Dat lukte nu niet. Probeer het zo opnieuw, of kies Nee.';
export function applyAylaUses(count: number) {
  if (count === 0) return 'Ayla mag nog geen bewijs uit je kluis bekijken, dus ze schrijft algemeen. Zet bij een bewijsstuk "Ayla mag dit bekijken en gebruiken" aan.';
  return count === 1 ? 'Ayla gebruikt alleen het bewijsstuk dat ze mag bekijken.' : `Ayla gebruikt alleen de ${count} bewijsstukken die ze mag bekijken.`;
}
export const APPLY_REWRITE_NAMES: Record<ApplyRewrite, string> = {
  shorter: 'Korter',
  stronger: 'Sterker voor deze vacature',
  english: 'In het Engels',
  formal: 'Formeler',
  personal: 'Persoonlijker',
};
export const APPLY_UNDO = 'Ongedaan maken';

export function applyPdfName(document: ApplyDocument, name: string, company: string) {
  return [document === 'cv' ? 'Cv' : 'Motivatiebrief', name, company].filter(Boolean).join(' ').replaceAll('/', '-');
}
/** On the letter itself, which stays in the language it is written in. */
export function applyLetterDate(date: Date) {
  return new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

// The Ayla field and the panel on the left (web)
export const APPLY_TASK_CV = 'Cv maken';
export const APPLY_TASK_LETTER = 'Brief schrijven';
export const APPLY_ASK_PLACEHOLDER = 'Vraag het aan Ayla';
export const APPLY_ASK_LABEL = 'Vraag Ayla iets over je cv of brief';
export const APPLY_ASK_SEND = 'Verstuur';
export const APPLY_ASK_HINT = 'Bijvoorbeeld: maak mijn profiel korter, schrijf de brief, of leg de nadruk op samenwerken.';
export const APPLY_STEPS_LABEL = 'Stappen van je sollicitatie';
export const APPLY_CONVERSATION_LABEL = 'Wat er in dit gesprek gebeurde';
export const APPLY_OPEN_SIDE = 'Stappen en gesprek openen';
export const APPLY_CLOSE_SIDE = 'Stappen en gesprek sluiten';
export const APPLY_TO_APPLICATION = 'Mijn sollicitatie';
export const APPLY_STEP_DESIGN_TODO = 'Kies een ontwerp';
export const APPLY_STEP_CONTENT_TODO = 'Kies wat erop komt';
export function applyStepContent(count: number) {
  return count === 1 ? '1 onderdeel op je cv' : `${count} onderdelen op je cv`;
}
export const APPLY_STEP_WRITING_TODO = 'Cv en brief schrijven en nalezen';
export const APPLY_STEP_WRITING = 'Klik op een onderdeel of vraag het Ayla';
export const APPLY_PANEL_CLOSE = 'Paneel sluiten';
export const APPLY_MISSING = 'Wat je nog mist';
export const APPLY_AYLA_MAY_USE = 'Wat Ayla mag gebruiken';
export function applyAylaMayUseCount(count: number, total: number) {
  if (total === 0) return 'Nog geen bewijs op je cv';
  return `${count} van de ${total} bewijsstukken op je cv`;
}
export const APPLY_SAID_GALLERY = 'Kies een ontwerp voor je cv en brief. Ze zijn al ingevuld met wat in je kluis staat; wisselen kan later altijd.';
export const APPLY_SAID_PROPOSAL = 'Dit is mijn voorstel voor wat erop komt, zodat je cv op één pagina past. Zet aan of uit wat je wilt laten zien.';
export function applySaidOpened(company: string) {
  return `Hier is je sollicitatie bij ${company}. Klik op een onderdeel om het aan te passen, of vraag het mij.`;
}
export const APPLY_SAID_SELF = 'Je cv staat klaar met wat in je kluis staat. De teksten schrijf je zelf: klik op een onderdeel, of vraag het mij.';
export const APPLY_SAID_FILLING = 'Ik schrijf je profiel, wat je deed bij je werk en projecten, en je brief. Dit kan even duren.';
export const APPLY_SAID_FILLED = 'Je cv en brief staan klaar. Lees ze na en pas aan wat niet klopt.';
export const APPLY_SAID_PROFILE = 'Ik heb je profiel geschreven. Lees het na; met Ongedaan maken komt je eigen tekst terug.';
export function applySaidProfile(focus: string) {
  return `Ik heb je profiel geschreven met de nadruk op "${focus}", voor zover je bewijs dat laat zien.`;
}
export const APPLY_SAID_LETTER = 'Ik heb je brief geschreven. Lees hem na en pas aan wat niet klopt.';
export function applySaidLetter(focus: string) {
  return `Ik heb je brief geschreven met de nadruk op "${focus}", voor zover je bewijs dat laat zien.`;
}
export function applySaidRewritten(how: ApplyRewrite) {
  return `Ik heb de tekst herschreven: ${APPLY_REWRITE_NAMES[how].toLowerCase()}. Met Ongedaan maken komt de vorige terug.`;
}
export const APPLY_SAID_FITTED = 'Ik heb weggelaten wat het minst bij de vacature past. Je cv past nu op 1 pagina.';
export const APPLY_SAID_FITS_ALREADY = 'Je cv past al op 1 pagina.';
/** The words in a question that ask for one of the ways to rewrite. */
export const APPLY_REWRITE_WORDS: [RegExp, ApplyRewrite][] = [
  [/\bkorter\b|\binkorten\b/, 'shorter'],
  [/\bsterker\b|\bkrachtiger\b/, 'stronger'],
  [/\bengels\b|\benglish\b/, 'english'],
  [/\bformeler\b|\bzakelijker\b/, 'formal'],
  [/\bpersoonlijker\b|\bwarmer\b/, 'personal'],
];
export const APPLY_ASK_PROFILE = 'Schrijf mijn profiel';
export const APPLY_ASK_LETTER = 'Schrijf de brief';
export const APPLY_ASK_QUESTIONS = 'Stel me vragen over mijn cv';
export const APPLY_SAID_UNDONE = 'De vorige tekst staat er weer.';

// On the start screen (iOS AylaDeadlineCard): an application whose deadline is close.
export function applyDeadlineCard(distance: ApplyDeadlineDistance) {
  if (distance.kind === 'today') return 'Je deadline is vandaag';
  if (distance.kind === 'overdue') return 'Je deadline is verlopen';
  return distance.days === 1 ? 'Je deadline is morgen' : `Je deadline is over ${distance.days} dagen`;
}
export const APPLY_OPEN_APPLICATION = 'Opent je sollicitatie';
