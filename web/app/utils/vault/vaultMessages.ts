import type { VaultItemCategory } from '~/types/vault';

// "Kluis aanvullen" (Figma FEDDIES 1167:12715, 1167:11759, 1167:12237, 1167:11255, 1167:10880). The category names and
// the checks match iOS (VaultCategory.swift, VaultItemDraft.swift and VaultMessages.swift).

export const VAULT_ADD_TITLE = 'Bewijs toevoegen';
export const VAULT_ADD_QUESTION = 'Wil je iets toevoegen?';
export const VAULT_ADD_YES = 'Ja';
export const VAULT_ADD_NO = 'Nee';
export const VAULT_ADD_CLOSE = 'Sluiten';
export const VAULT_ADD_NEXT = 'Volgende';
export const VAULT_ADD_BACK = 'Terug';
export const VAULT_ADD_SAVING = 'Bezig met opslaan…';
export const VAULT_ADD_STEPS = ['Basis', 'Documenten', 'Vaardigheden', 'Toestemming'] as const;

export const VAULT_DROP_FILE = 'Sleep een bestand hierheen of kies een bestand';
export const VAULT_UPLOAD_HINT = 'PDF, Word, tekst of foto, tot 20 MB';
export const VAULT_OR = 'Of';
export const VAULT_WITHOUT_FILE_TITLE = 'Voeg een ervaring toe zonder bestand';
export const VAULT_WITHOUT_FILE_MESSAGE = 'Heb je geen document? Dan kun je je ervaring zelf beschrijven.';
export const VAULT_REMOVE_FILE = 'Bestand weghalen';

export const VAULT_FIELD_TITLE = 'Titel';
export const VAULT_FIELD_CATEGORY = 'Soort bewijs';
export const VAULT_FIELD_CATEGORY_PLACEHOLDER = 'Kies een soort';
export const VAULT_FIELD_ORGANISATION = 'Organisatie / school';
export const VAULT_FIELD_PERIOD = 'Periode';
export const VAULT_FIELD_ISSUED = 'Behaald op';
export const VAULT_FIELD_PERIOD_KIND = 'Periode of één datum';
export const VAULT_PERIOD_RANGE = 'Van – tot';
export const VAULT_PERIOD_ONE_DATE = 'Eén datum';
export const VAULT_FIELD_START = 'Van';
export const VAULT_FIELD_END = 'Tot';
export const VAULT_FIELD_END_HINT = 'Leeg als je dit nog doet';
export const VAULT_DATE_PLACEHOLDER_DAY = 'dd-mm-jjjj';
export const VAULT_DATE_PLACEHOLDER_MONTH = 'mm-jjjj';
export const VAULT_DATE_PICK = 'Kies in de kalender';
export const VAULT_FIELD_DESCRIPTION = 'Beschrijving';
export const VAULT_REQUIRED = 'verplicht';

export const VAULT_COVER = 'Omslag';
export const VAULT_NO_COVER = 'Geen omslag';
export const VAULT_LOGO = 'Logo';
export const VAULT_LOGO_HINT = 'Komt in de cirkel op je kaart, bijvoorbeeld het logo van je school of werkgever.';
export const VAULT_LOGO_CHOOSE = 'Logo kiezen';
export const VAULT_LOGO_REPLACE = 'Ander logo kiezen';
export const VAULT_LOGO_REMOVE = 'Logo weghalen';
export const VAULT_LOGO_FROM_ORGANISATION = 'Het logo van de organisatie staat al op je kaart.';
export const VAULT_COVER_HINT = 'Je eigen foto in de band boven je kaart';
export const VAULT_COVER_CHOOSE = 'Omslag kiezen';
export const VAULT_COVER_REPLACE = 'Andere omslag kiezen';
export const VAULT_COVER_REMOVE = 'Omslag weghalen';
export const VAULT_NO_COVER_WITH_LOGO = 'De band krijgt de sterkste kleur uit je logo.';
export const VAULT_NO_COVER_WITHOUT_LOGO = 'Kies je een logo, dan krijgt de band de sterkste kleur daaruit.';
export const VAULT_LOGO_HINT_CHOSEN = 'Kies het logo om het te verplaatsen, te vervangen of weg te halen.';
export const VAULT_COVER_CHOSEN = 'Staat in de band boven je kaart';
export const VAULT_COVER_ACTIONS = 'Omslag aanpassen';
export const VAULT_REFRAME = 'Verplaatsen en schalen';
export const VAULT_REFRAME_HINT = 'Sleep om te verplaatsen, schuif om te schalen';
export const VAULT_REFRAME_ZOOM = 'Schaal';
export const VAULT_REFRAME_USE = 'Gebruiken';
export const VAULT_IMAGE_UNREADABLE = 'Deze afbeelding kan niet worden geopend. Kies een JPG of PNG.';
export const VAULT_CARD_PREVIEW = 'Zo ziet je kaart eruit';
export const VAULT_DOCUMENTS = 'Documenten';
export const VAULT_DOCUMENTS_EMPTY = 'Nog geen document. Zonder bestand kan ook: dan staat je ervaring er zelf beschreven in.';
export const VAULT_ADD_DOCUMENT = 'Document toevoegen';
export const VAULT_ADD_ANOTHER_DOCUMENT = 'Nog een document toevoegen';
export const VAULT_DOCUMENTS_FULL = (max: number) => `Je kunt tot ${max} documenten toevoegen.`;
export const VAULT_IMAGES_NOT_YET =
  'Je bewijs staat in je kluis. Het logo en de omslag kunnen nog niet bewaard worden; dat komt binnenkort.';

export const VAULT_SKILLS_FROM_VAULT = 'Vaardigheden uit mijn kluis';
export const VAULT_AYLA_SKILLS_INTRO =
  'Ayla kan vaardigheden voorstellen die bij dit bewijs passen. Ze kijkt naar wat je invulde en naar je bestanden, alleen voor dit voorstel.';
/** Under her proposals: what Ayla looked at, so it is clear where they come from. */
export const VAULT_AYLA_SKILLS_LOOKED_AT = (files: number) =>
  files === 0
    ? 'Ayla keek alleen naar wat je invulde.'
    : files === 1
      ? 'Ayla keek naar wat je invulde en naar 1 bestand, alleen voor dit voorstel.'
      : `Ayla keek naar wat je invulde en naar ${files} bestanden, alleen voor dit voorstel.`;
export const VAULT_AYLA_SKILLS_ASK = 'Vraag Ayla om voorstellen';
export const VAULT_AYLA_SKILLS_AGAIN = 'Opnieuw vragen';
export const VAULT_AYLA_SKILLS_THINKING = 'Ayla bekijkt je bewijs…';
export const VAULT_AYLA_SKILLS_NONE =
  'Ayla vond geen nieuwe vaardigheden in dit bewijs. Vul de omschrijving aan of voeg een bestand toe en vraag het opnieuw.';
export const VAULT_AYLA_SKILLS_FAILED = 'Ayla kon nu geen voorstel doen. Probeer het zo nog een keer.';
export const VAULT_AYLA_SKILLS_NO_CONNECTION = 'Geen verbinding. Probeer het zo nog een keer.';
export const VAULT_AYLA_SKILLS_SIGNED_OUT = 'Je bent niet meer ingelogd. Log opnieuw in en vraag het nog een keer.';
export const VAULT_AYLA_SKILLS_NOT_READY = 'Ayla kan nog geen vaardigheden voorstellen. Dat komt binnenkort.';
export const VAULT_SKILLS_FROM_AYLA = 'Voorstel van';
export const VAULT_SKILLS_ADD_OWN = 'Zelf een vaardigheid toevoegen';
export const VAULT_SKILLS_SEARCH = 'Zoek een vaardigheid of voeg er zelf een toe';
export const VAULT_SKILLS_NONE_IN_VAULT = 'Er staan nog geen vaardigheden in je kluis.';
export const VAULT_SKILLS_SELECTED = 'Gekozen vaardigheden';
export const VAULT_SKILL_ADD = 'Toevoegen';
export const VAULT_SKILL_REMOVE = 'Weghalen';
export const VAULT_SKILL_ADD_TYPED = (name: string) => `“${name}” toevoegen`;

export const VAULT_DONE_TITLE = 'Bewijs toegevoegd';
export const VAULT_DONE_MESSAGE = 'Het staat als Niet geverifieerd in je kluis, tot een school of werkgever het verifieert.';
export const VAULT_CONSENT = (hasFile: boolean) =>
  hasFile ? 'Ayla mag dit document bekijken en gebruiken' : 'Ayla mag dit bewijs bekijken en gebruiken';
export const VAULT_CONSENT_MEANING = 'Dan neemt Ayla dit mee in je vragen en zoekopdrachten. Je kunt het altijd weer uitzetten.';
export const VAULT_DONE_FINISH = 'Afronden';

export const VAULT_DISCARD_TITLE = 'Stoppen met toevoegen?';
export const VAULT_DISCARD_MESSAGE = 'Wat je hebt ingevuld, wordt niet bewaard.';
export const VAULT_DISCARD_KEEP = 'Verder met toevoegen';
export const VAULT_DISCARD_CONFIRM = 'Stoppen';

export const VAULT_PROBLEM_TITLE = 'Geef het bewijs een titel.';
export const VAULT_PROBLEM_TITLE_TOO_LONG = 'De titel mag maximaal 200 tekens zijn.';
export const VAULT_PROBLEM_CATEGORY = 'Kies wat voor bewijs dit is.';
export const VAULT_PROBLEM_ORGANISATION = 'Vul de organisatie of school in.';
export const VAULT_PROBLEM_START_MISSING = 'Vul ook in wanneer het begon.';
export const VAULT_PROBLEM_END_BEFORE_START = 'De einddatum ligt voor de begindatum.';
export const VAULT_PROBLEM_DAY_INCOMPLETE = 'Typ de datum als dd-mm-jjjj, bijvoorbeeld 15-03-2026.';
export const VAULT_PROBLEM_MONTH_INCOMPLETE = 'Typ de maand als mm-jjjj, bijvoorbeeld 03-2026.';
export const VAULT_PROBLEM_DAY_DOES_NOT_EXIST = 'Deze dag bestaat niet in die maand. Kijk de dag na.';
export const VAULT_PROBLEM_YEAR_OUT_OF_RANGE = 'Dit jaar klopt niet.';
export const VAULT_PROBLEM_DATE_WRONG = 'Deze datum klopt niet.';
export const VAULT_PROBLEM_MONTH_DOES_NOT_EXIST = 'Deze maand klopt niet.';
export const VAULT_PROBLEM_DESCRIPTION = 'Vertel kort wat je hebt gedaan of geleerd.';
export const VAULT_PROBLEM_DESCRIPTION_TOO_LONG = 'De omschrijving is te lang.';
export const VAULT_PROBLEM_FILE = 'Kies een bestand, of voeg een ervaring toe zonder bestand.';
export const VAULT_PROBLEM_COVER = 'Kies een afbeelding voor de omslag, of kies Geen omslag.';
export const VAULT_FILE_TOO_BIG = 'Dit bestand is groter dan 20 MB. Kies een kleiner bestand.';
export const VAULT_FILE_TYPE = 'Dit soort bestand kan niet in je kluis. Kies een PDF, Word-bestand, foto of tekstbestand.';
export const VAULT_COVER_TYPE = 'Kies een JPG-, PNG- of HEIC-afbeelding.';
export const VAULT_FILE_EMPTY = 'Dit bestand is leeg.';

export const VAULT_SAVE_FAILED = 'Je bewijs kon niet worden opgeslagen. Probeer het zo nog een keer.';
export const VAULT_CONSENT_FAILED = 'Je toestemming kon niet worden opgeslagen. Probeer het opnieuw.';

export const VAULT_CATEGORY_TITLES: Record<VaultItemCategory, string> = {
  diplomas: 'Diploma',
  certificates: 'Certificaat',
  badges: 'Badge',
  projects: 'Project',
  workExperience: 'Werkervaring',
  internships: 'Stage',
  skills: 'Vaardigheid',
  feedback: 'Feedback',
  reflections: 'Reflectie',
  other: 'Overig',
};

/** Obtained on one day (a date), or done for a while (a start and an end), as on iOS. */
export function hasPeriod(category: VaultItemCategory | '') {
  return !['diplomas', 'certificates', 'badges'].includes(category);
}

/** "PDF - 2,4 MB", as under the file in the design. */
export function describeFile(file: File) {
  const extension = file.name.split('.').pop()?.toUpperCase() ?? '';
  const megabytes = file.size / 1024 / 1024;
  const size = megabytes >= 1
    ? `${megabytes.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(file.size / 1024))} KB`;
  return extension ? `${extension} - ${size}` : size;
}

// The vault itself (iOS VaultMessages.swift, VaultScreen.swift and the Figma vault grid 1209:55066 and list 1209:53998).
export const VAULT_TITLE = 'Kluis';
export const VAULT_EMPTY_TITLE = 'Je kluis is nog leeg';
export const VAULT_EMPTY_MESSAGE = "Bewaar hier je diploma's, certificaten, projecten en ervaringen. Dan heb je alles op één plek.";
export const VAULT_NO_RESULTS_TITLE = 'Niets gevonden';
export const VAULT_NO_RESULTS_MESSAGE = 'Probeer een ander woord of zet de filters uit.';
export const VAULT_EMPTY_FOLDER_MESSAGE = 'Klik op Toevoegen om bewijs in deze map te zetten.';
export const VAULT_LOAD_FAILED_TITLE = 'Je kluis kon niet laden';
export const VAULT_LOADING = 'Je kluis wordt geladen';
export const VAULT_RETRY = 'Opnieuw proberen';
export const VAULT_PROBLEM_TITLE_GENERIC = 'Dat lukte niet';
export const VAULT_OK = 'OK';

export const VAULT_FILTER_ALL = 'Alle';
export const VAULT_FILTER_STATUS = 'Status';
export const VAULT_FILTER_SOURCE = 'Bron';
export const VAULT_FILTER_ORDER = 'Volgorde';
export const VAULT_FILTER_CLEAR = 'Filters wissen';
export const VAULT_VIEW = 'Weergave';
export const VAULT_SHOW_GRID = 'Toon als raster';
export const VAULT_SHOW_LIST = 'Toon als lijst';
export const VAULT_SEARCH = 'Zoeken in je kluis';
export const VAULT_SEARCH_CLOSE = 'Zoeken sluiten';
export const VAULT_SEARCH_PLACEHOLDER = 'Zoek op titel, organisatie of vaardigheid';
export const VAULT_ADD_BUTTON = 'Toevoegen';
export const VAULT_ADD_ITEM = 'Bewijs toevoegen';
export const VAULT_ADD_TO_FOLDER_LABEL = (folder: string) => `Bewijs toevoegen aan ${folder}`;
// Adding in a folder asks first: evidence you already have, or new evidence (iOS VaultMessages).
export const VAULT_ADD_EXISTING = 'Bestaand bewijs';
export const VAULT_ADD_NEW = 'Nieuw bewijs';
export const VAULT_ADD_EXISTING_CONFIRM = (count: number) => (count ? `Voeg toe (${count})` : 'Voeg toe');
export const VAULT_ITEMS_MOVED_INTO = (count: number, folder: string) => `${count} items staan nu in ${folder}.`;
export const VAULT_SHOW_MORE = 'Meer tonen';
export const VAULT_BACK_TO_VAULT = 'Terug naar je kluis';
export const VAULT_FOLDERS = 'Mappen';

// One verb for evidence everywhere: verifiëren (docs/ui-teksten.md, iOS VaultMessages).
export const VAULT_STATUS_TITLES = { verified: 'Geverifieerd', toVerify: 'Niet geverifieerd', rejected: 'Afgewezen' } as const;
export const VAULT_STATUS_AWAITING_TITLE = 'Wordt geverifieerd';
export const VAULT_STATUS_EXPLANATIONS = {
  verified:
    'Een school, opleiding of werkgever heeft gecontroleerd dat dit klopt. Pas je iets aan, dan moet het opnieuw geverifieerd worden.',
  toVerify: 'Dit heb je zelf toegevoegd. Nog geen school, opleiding of werkgever heeft gecontroleerd dat het klopt.',
  rejected: 'De organisatie kon niet verifiëren dat dit klopt. Kijk of alles klopt, pas het zo nodig aan en vraag het opnieuw aan.',
} as const;
// The explanation behind the status label (iOS VaultStatusInfo): the three steps every piece of evidence goes through.
export const VAULT_STATUS_INFO_HINT = 'Klik voor uitleg';
export const VAULT_STATUS_INFO_LABEL = (status: string) => `Status: ${status}. Klik voor uitleg`;
export const VAULT_STATUS_STEPS_TITLE = 'De stappen van verifiëren';
export const VAULT_STATUS_STEP_ADDED = 'Je zet het zelf in je kluis.';
export const VAULT_STATUS_STEP_CHECKING = 'Je vraagt een school, opleiding of werkgever om het te controleren.';
export const VAULT_STATUS_STEP_VERIFIED = 'Zij hebben gecontroleerd dat het klopt. Scholen en werkgevers kunnen erop vertrouwen.';
export const VAULT_STATUS_STEP_REJECTED = 'Zij konden niet verifiëren dat het klopt. Pas het aan en vraag het opnieuw aan.';
export const VAULT_STATUS_STEP_STATES = { current: 'Hier staat je bewijs nu', done: 'Gedaan', todo: 'Nog niet' } as const;
export const VAULT_SOURCE_TITLES = {
  user: 'Zelf toegevoegd',
  organization: 'Van een organisatie',
  ayla: 'Voorgesteld door Ayla',
  import: 'Uit je wallet (demo)',
} as const;
export const VAULT_ORIGIN_TITLES = { own: 'Zelf toegevoegd', organisation: 'Van een organisatie', ayla: 'Via Ayla' } as const;
export const VAULT_ORDER_TITLES = { newest: 'Nieuwste eerst', oldest: 'Oudste eerst', custom: 'Eigen volgorde' } as const;
export const VAULT_DRAG_TO_FOLDER = 'Laat los op een map om het daarheen te verplaatsen.';
export const VAULT_MOVED_INTO = (title: string, folder: string) => `${title} staat nu in ${folder}.`;

export const VAULT_DETAIL_STATUS = 'Status';
export const VAULT_DETAIL_DATA = 'Gegevens';
export const VAULT_DETAIL_DESCRIPTION = 'Omschrijving';
export const VAULT_DETAIL_SKILLS = 'Vaardigheden';
export const VAULT_DETAIL_FILES = 'Bestanden';
export const VAULT_DOWNLOAD_FILE = (name: string) => `${name} downloaden`;
export const VAULT_DOWNLOAD_ALL = 'Alles downloaden';
export const VAULT_DOWNLOAD_FAILED = 'Downloaden lukte niet. Probeer het opnieuw.';
export const VAULT_DETAIL_DONE = 'Klaar';
export const VAULT_EDIT = 'Aanpassen';
export const VAULT_EDIT_TITLE = 'Bewijs aanpassen';
export const VAULT_RECONFIRM_TITLE = 'Dit bewijs is geverifieerd';
export const VAULT_RECONFIRM_MESSAGE =
  'Pas je de gegevens of bestanden aan, dan staat het weer als Niet geverifieerd in je kluis. Daarna kun je het opnieuw laten verifiëren.';
export const VAULT_RECONFIRM_QUESTION = 'Opnieuw laten verifiëren?';
export const VAULT_DISCARD_CHANGES_TITLE = 'Wijzigingen weggooien?';
export const VAULT_DISCARD_CHANGES_CONFIRM = 'Weggooien';
export const VAULT_DISCARD_CHANGES_MESSAGE = 'Wat je hebt aangepast, wordt niet bewaard.';
export const VAULT_DISCARD_CHANGES_KEEP = 'Verder met aanpassen';
export const VAULT_IN_FOLDERS = 'In mappen';
export const VAULT_FIELD_FOLDERS = 'Mappen';
export const VAULT_NO_FOLDER = 'Geen map';
export const VAULT_NEW_KIND_FOLDER = (name: string) => `${name} (nieuwe map)`;
export const VAULT_SAVE = 'Bewaren';
export const VAULT_SAVING = 'Bewaren…';
export const VAULT_CANCEL = 'Annuleren';
export const VAULT_DELETE = 'Verwijderen';
export const VAULT_DELETE_TITLE = 'Uit je kluis verwijderen?';
export const VAULT_DELETE_MESSAGE =
  'Dit haalt het item en de bestanden erbij voorgoed uit je kluis, ook op je telefoon. Dit kun je niet ongedaan maken.';
export const VAULT_MORE_SKILLS = (count: number) => `en nog ${count}`;

export const VAULT_NEW_FOLDER_TITLE = 'Nieuwe map';
export const VAULT_EDIT_FOLDER_TITLE = 'Map aanpassen';
export const VAULT_FOLDER_CREATE = 'Map aanmaken';
export const VAULT_FOLDER_NAME = 'Naam';
export const VAULT_FOLDER_NAME_PLACEHOLDER = 'Bijvoorbeeld Stage of Bijbaan';
export const VAULT_FOLDER_COLOR = 'Kleur';
export const VAULT_FOLDER_CUSTOM_COLOR = 'Eigen kleur';
export const VAULT_FOLDER_COLOR_NOT_READY = 'Deze kleur kan nog niet worden bewaard. Kies Groen, Blauw, Roze, Oranje of Paars.';
export const VAULT_FOLDER_ICON = 'Icoon';
export const VAULT_FOLDER_NAME_MISSING = 'Geef je map een naam.';
export const VAULT_FOLDER_NAME_TAKEN = 'Je hebt al een map met deze naam. Kies een andere naam.';
export const VAULT_FOLDER_EDIT = 'Map aanpassen';
export const VAULT_FOLDER_DELETE = 'Map verwijderen';
export const VAULT_FOLDER_PIN = 'Vastzetten';
export const VAULT_FOLDER_UNPIN = 'Losmaken';
export const VAULT_FOLDER_PINNED = 'Vastgezet';
export const VAULT_FOLDER_PINNED_ANNOUNCEMENT = (name: string) => `${name} staat nu vooraan.`;
export const VAULT_FOLDER_UNPINNED_ANNOUNCEMENT = (name: string) => `${name} is losgemaakt.`;
export const VAULT_FOLDER_DELETE_TITLE = 'Map verwijderen?';
export const VAULT_FOLDER_DELETE_MESSAGE = 'De items in deze map blijven gewoon in je kluis staan.';
export const VAULT_FOLDER_EMPTY_TITLE = (name: string) => `${name} is nog leeg`;
export const VAULT_ALL_FOLDERS = (count: number) => `Alle mappen (${count})`;
export const VAULT_ALL_FOLDERS_TITLE = 'Alle mappen';
export const VAULT_FOLDERS_COUNT = (count: number) => (count === 1 ? '1 map' : `${count} mappen`);
export const VAULT_FOLDERS_SEARCH = 'Zoeken in je mappen';
export const VAULT_FOLDERS_NONE_FOUND = (query: string) => `Geen mappen gevonden voor "${query}".`;
export const VAULT_FOLDER_ACTIONS = (name: string) => `Opties voor ${name}`;
export const VAULT_ITEM_ACTIONS = (title: string) => `Opties voor ${title}`;

// The names of the themes in Instellingen.
export const VAULT_FOLDER_COLOR_TITLES = {
  green: 'Groen',
  blue: 'Blauw',
  gold: 'Goud',
  rose: 'Roze',
  rust: 'Oranje',
  purple: 'Paars',
  red: 'Rood',
  lime: 'Limoen',
  slate: 'Grijs',
} as const;
export const VAULT_FOLDER_ICON_TITLES = {
  folder: 'Map',
  briefcase: 'Koffer',
  'academic-cap': 'Afstudeerhoed',
  'check-badge': 'Keurmerk',
  'wrench-screwdriver': 'Gereedschap',
  'chat-bubble-left-ellipsis': 'Tekstballon',
  star: 'Ster',
  heart: 'Hart',
  'code-bracket': 'Code',
  'light-bulb': 'Lampje',
  'rocket-launch': 'Raket',
  'globe-europe-africa': 'Wereldbol',
  'paint-brush': 'Kwast',
  'document-text': 'Document',
  'user-group': 'Groep',
  trophy: 'Beker',
} as const;

export const VAULT_ERROR_NO_CONNECTION = 'Je kluis is niet bereikbaar. Controleer je internetverbinding en probeer het opnieuw.';
export const VAULT_ERROR_NOT_SIGNED_IN = 'Je bent niet meer ingelogd. Log opnieuw in om je kluis te openen.';
export const VAULT_ERROR_NOT_ALLOWED = 'Dit mag niet met je account. Log opnieuw in en probeer het nog een keer.';
export const VAULT_ERROR_GENERIC = 'Er ging iets mis. Probeer het zo nog een keer.';
export const VAULT_ERROR_NOT_READY = 'Dit is nog niet beschikbaar. Probeer het later nog een keer.';

// Laten verifiëren (iOS VaultRequestConfirmationSheet). The rest of its texts are in verificationMessages.ts.
export const VAULT_REQUEST_ACTION = 'Laten verifiëren';
export const VAULT_REQUEST_AGAIN_ACTION = 'Opnieuw laten verifiëren';

// "Laat Ayla invullen" (iOS VaultMessages, aylaFill...)
export const VAULT_AYLA_FILL = 'Laat Ayla invullen';
export const VAULT_AYLA_FILL_READING_BUTTON = 'Ayla leest…';
export const VAULT_AYLA_FILL_READING = 'Ayla leest je bestanden en vult alvast in…';
export const VAULT_AYLA_FILL_STOP = 'Zelf invullen';
export const VAULT_AYLA_FILL_AGAIN = 'Opnieuw proberen';
export const VAULT_AYLA_FILL_EMPTY = 'Ayla kon niets uit je bestand halen. Vul het zelf in.';
export const VAULT_AYLA_FILL_NOT_READY = 'Invullen door Ayla is nog niet beschikbaar. Vul het zelf in.';
export const VAULT_AYLA_FILL_NO_CONNECTION = 'Geen verbinding. Probeer het zo nog een keer, of vul het zelf in.';
export const VAULT_AYLA_FILL_FAILED = 'Ayla kon je bestand nu niet lezen. Probeer het zo nog een keer, of vul het zelf in.';
export const VAULT_AYLA_FILLED_TITLE = 'Ayla heeft dit ingevuld';
export const VAULT_AYLA_FILLED_MESSAGE = 'Controleer alles voordat je verdergaat. Wat Ayla niet in je bestand zag, is leeg gebleven.';
export const VAULT_AYLA_FILLED_ANNOUNCEMENT = 'Ayla heeft het bewijs ingevuld. Controleer de velden.';
export const VAULT_AYLA_SPLIT_ONE = 'Eén bewijs';
export const VAULT_AYLA_SPLIT_APART = 'Apart toevoegen';
export const VAULT_AYLA_COVER_NOTE = 'Foto uit je document, gekozen door Ayla';
export const VAULT_NEXT_EVIDENCE = 'Volgende bewijs';
export const VAULT_NEXT_EVIDENCE_SKIP = 'Klaar';

/** "Door Ayla · pagina 1": short, so it fits under a field in two columns. */
export const VAULT_FILLED_BY_AYLA = (source: string | null) => (source ? `Door Ayla · ${source}` : 'Ingevuld door Ayla');
export const VAULT_AYLA_SPLIT_TITLE = (titles: string[]) => {
  const list = titles.length > 1 ? `${titles.slice(0, -1).join(', ')} en ${titles[titles.length - 1]}` : (titles[0] ?? '');
  return `Ayla ziet ${titles.length} bewijzen: ${list}.`;
};
export const VAULT_AYLA_SPLIT_HINT = (apart: boolean, first: string) =>
  apart ? `Je voegt ze na elkaar toe, elk al ingevuld. Eerst ${first}.` : 'Al je bestanden komen bij dit ene bewijs.';
export const VAULT_AYLA_LOGO_NOTE = (source: string | null) =>
  source ? `Logo van ${source}, gevonden door Ayla` : 'Logo uit je document, gekozen door Ayla';
export const VAULT_NEXT_EVIDENCE_NOTE = (title: string) => `Ga verder met ${title}, al ingevuld door Ayla. Of kies Klaar om te stoppen.`;

export const VAULT_DRAFT_BACK = 'Je concept is terug, zoals je het net achterliet.';
export const VAULT_DRAFT_START_OVER = 'Opnieuw beginnen';

export const SEARCH_CLEAR = 'Zoekopdracht wissen';

export const VAULT_FILE_DOWNLOAD = 'Downloaden';
export const VAULT_FILE_CLOSE = 'Bestand sluiten';
export const VAULT_FILE_LOADING = 'Bestand laden…';
export const VAULT_FILE_FAILED = 'Dit bestand kon niet worden geopend. Probeer het opnieuw.';
export const VAULT_FILE_NO_PREVIEW = 'Dit bestandstype kan hier niet worden getoond. Download het om het te openen.';

// "Haal bewijs uit je wallet" (demo, iOS VaultMessages wallet...). The wallet and the check are made up; the texts say so.
export const VAULT_WALLET_CHOICE_TITLE = 'Haal bewijs uit je wallet';
export const VAULT_WALLET_CHOICE_MESSAGE =
  "Diploma's, certificaten en badges die je school of werkgever al ondertekende. Ze komen geverifieerd in je kluis.";
export const VAULT_WALLET_TITLE = 'Uit je wallet';
export const VAULT_WALLET_DEMO = 'Demo';
export const VAULT_WALLET_STEPS = ['Kiezen', 'Controleren', 'Toestemming'] as const;
export const VAULT_WALLET_INTRO =
  'Kies wat je in je kluis zet. Het komt erin als Geverifieerd, omdat je school of werkgever het al ondertekende.';
export const VAULT_WALLET_DEMO_MESSAGE =
  'Dit is een demo: de wallet en de controle zijn nagemaakt, met verzonnen bewijs. Er gaat niets naar of uit een echte wallet.';
export const VAULT_WALLET_LOADING = 'Je wallet openen…';
export const VAULT_WALLET_IN_VAULT = 'In je kluis';
export const VAULT_WALLET_ALL_IN_VAULT = 'Alles uit je wallet staat al in je kluis.';
export const VAULT_WALLET_CHOOSE_FIRST = 'Kies eerst iets';
export const VAULT_WALLET_ADD = (count: number) => `Voeg ${count} toe`;
export const VAULT_WALLET_CHOSEN = 'Gekozen';
export const VAULT_WALLET_NOT_CHOSEN = 'Niet gekozen';
export const VAULT_WALLET_CHECKING = 'Controleren…';
export const VAULT_WALLET_CHECKING_BADGE = 'Controleren';
export const VAULT_WALLET_CHECKING_INTRO =
  'PAVE kijkt bij elk bewijsstuk of het echt is: wie het ondertekende, of die uitgever bekend is en of het nog geldt.';
export const VAULT_WALLET_CHECKS = ['Handtekening controleren…', 'Uitgever opzoeken…', 'Kijken of het nog geldt…'] as const;
export const VAULT_WALLET_DONE_TITLE = 'In je kluis';
export const VAULT_WALLET_ADDED = (count: number) =>
  count === 1 ? '1 bewijsstuk staat geverifieerd in je kluis.' : `${count} bewijsstukken staan geverifieerd in je kluis.`;
export const VAULT_WALLET_CONSENT = (count: number) =>
  count === 1 ? 'Ayla mag dit bewijs bekijken en gebruiken' : 'Ayla mag deze bewijsstukken bekijken en gebruiken';
export const VAULT_WALLET_FINISH = 'Klaar';
export const VAULT_WALLET_FAILED = 'Je wallet kon niet geopend worden. Probeer het zo nog eens.';
export const VAULT_WALLET_NOT_SET_UP = 'De demowallet staat nog niet aan. Vraag het team om de functie vault-wallet te zetten.';
export const VAULT_WALLET_IMPORT_FAILED = 'Het lukte niet om dit in je kluis te zetten. Probeer het zo nog eens.';
export const VAULT_WALLET_RETRY = 'Opnieuw proberen';
export const VAULT_WALLET_STEP_ANNOUNCEMENT = (index: number) => `Stap ${index + 1} van 3: ${VAULT_WALLET_STEPS[index]}`;
