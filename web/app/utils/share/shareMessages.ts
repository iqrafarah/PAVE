import type { FairApplication, ProfileShare, ShareDraft, ShareLook, ShareSelection, ShareTemplate } from '~/types/share';
import type { ShareSelectionProblem } from '~/utils/share/share';

// The words of Profiel en delen, the same as on iOS (SharingMessages.swift). Kept in docs/ui-teksten.md under
// "Profiel en delen".

export const SHARE_PAGE_TITLE = 'Profiel';
export const SHARE_INTRO = 'Jij bepaalt wat je deelt, met wie en hoe lang. Je kunt het altijd pauzeren of intrekken.';
export const SHARE_LIVE = 'Nu gedeeld';
export const SHARE_EARLIER = 'Eerder gedeeld';
export const SHARE_MORE = 'Meer';
export const SHARE_LOADING = 'Even laden…';
export const SHARE_NOT_SET_UP = 'Delen is nog niet beschikbaar in dit account.';
export const SHARE_LOAD_FAILED = 'Je gedeelde profielen konden niet worden geladen. Probeer het zo opnieuw.';
export const SHARE_ACTION_FAILED = 'Dat lukte niet. Probeer het zo opnieuw.';
export const SHARE_TRY_AGAIN = 'Opnieuw proberen';
export const SHARE_NOTHING_SHARED = 'Je deelt nu niets';
export const SHARE_NOTHING_SHARED_HINT = 'Kies hieronder voor wie je iets wilt delen. Jij kiest per onderdeel wat erin staat.';
export const SHARE_BACK = 'Terug';
export const SHARE_BACK_TO_PROFILE = 'Terug naar Profiel';
export const SHARE_CANCEL = 'Annuleer';
export const SHARE_DONE = 'Klaar';
export const SHARE_YOU = 'Jij';

export const SHARE_TEMPLATE_TITLES: Record<ShareTemplate, string> = {
  employer: 'Werkgever',
  education: 'Onderwijs',
  municipality: 'Gemeente',
  fair: 'Banenbeurs',
};

export const SHARE_TEMPLATE_HINTS: Record<ShareTemplate, string> = {
  employer: 'Cv, brief en wat je hebt gedaan, voor een sollicitatie.',
  education: "Diploma's, certificaten en projecten, voor een opleiding.",
  municipality: 'Wat je hebt behaald en gewerkt, voor de gemeente.',
  fair: 'Een korte kaart om te laten scannen op een beurs.',
};

/** The name a new selection for this recipient starts with. */
export const SHARE_SELECTION_NAMES: Record<ShareTemplate, string> = {
  employer: 'Voor werkgevers',
  education: 'Voor school',
  municipality: 'Voor de gemeente',
  fair: 'Voor de banenbeurs',
};

const DAY_TITLES: Record<number, string> = { 1: '1 dag', 7: '1 week', 14: '2 weken', 30: '1 maand', 90: '3 maanden' };
export const SHARE_DAYS_TITLE = (days: number) => DAY_TITLES[days] ?? `${days} dagen`;

function longDay(date: Date | string, withWeekday = false) {
  return new Date(date).toLocaleDateString(paveLocale(), { weekday: withWeekday ? 'long' : undefined, day: 'numeric', month: 'long' });
}

function clock(date: Date | string) {
  return new Date(date).toLocaleTimeString(paveLocale(), { hour: '2-digit', minute: '2-digit' });
}

function capitalised(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function evidence(count: number) {
  return count === 1 ? '1 bewijsstuk' : `${count} bewijsstukken`;
}

/** "Nog 3 dagen", "Nog 5 uur", "Gepauzeerd", "Verlopen" or "Ingetrokken". */
export function shareRemaining(share: ProfileShare, now = Date.now()) {
  switch (shareState(share, now)) {
    case 'revoked':
      return 'Ingetrokken';
    case 'expired':
      return 'Verlopen';
    case 'paused':
      return 'Gepauzeerd';
    default: {
      const hours = (new Date(share.expiresAt).getTime() - now) / 3_600_000;
      if (hours < 24) return hours < 1 ? 'Nog minder dan een uur' : `Nog ${Math.floor(hours)} uur`;
      const days = Math.ceil(hours / 24);
      return days === 1 ? 'Nog 1 dag' : `Nog ${days} dagen`;
    }
  }
}

export function shareLooksCount(count: number) {
  if (count === 0) return 'Nog niet bekeken';
  return count === 1 ? '1 keer bekeken' : `${count} keer bekeken`;
}

/** "2 keer bekeken · laatst 09:49". */
export function shareLooksLine(share: ProfileShare) {
  const last = share.looks[0];
  if (!last) return shareLooksCount(0);
  return `${shareLooksCount(share.looks.length)} · laatst ${notificationTime(last.date)}`;
}

// The profile card
export const SHARE_EVIDENCE_COUNT = (count: number, verified: number) =>
  verified === 0 ? evidence(count) : `${evidence(count)} · ${verified} geverifieerd`;
export const SHARE_STUDENT = (diploma: string) => `Student ${diploma}`;
export const SHARE_NAME_MISSING = 'Nog niet ingevuld bij Instellingen › Account';

// Selecties
export const SHARE_SELECTIONS = 'Selecties';
export const SHARE_SELECTIONS_HINT =
  'Een selectie is wat je één keer kiest voor een soort ontvanger. Klik op een rij om hem samen te stellen of aan te passen, met Delen deel je hem.';
export const SHARE_SELECTION_NEW = 'Nieuwe selectie';
export const SHARE_SELECTION_EDIT = 'Selectie aanpassen';
export const SHARE_SELECTION_NAME = 'Naam van de selectie';
export const SHARE_SELECTION_FOR = 'Voor wie';
export const SHARE_SELECTION_ITEMS = 'Wat erin staat';
export const SHARE_SELECTION_SAVE = 'Bewaar selectie';
export const SHARE_SELECTION_SAVING = 'Bewaren…';
export const SHARE_SELECTION_DELETE = 'Verwijder selectie';
export const SHARE_SELECTION_DELETE_QUESTION = (name: string) => `${name} verwijderen?`;
export const SHARE_SELECTION_DELETE_HINT = 'Wat je met deze selectie al deelde, blijft gedeeld tot je het intrekt.';
export const SHARE_SELECTION_SAVE_FAILED = 'De selectie kon niet worden bewaard. Probeer het opnieuw.';
export const SHARE_SELECTION_DELETE_FAILED = 'De selectie kon niet worden verwijderd. Probeer het opnieuw.';
export const SHARE_SELECTION_SUMMARY = 'Over jou (niet verplicht)';
export const SHARE_SELECTION_SUMMARY_PROMPT = 'Twee of drie zinnen die ze als eerste lezen';
export const SHARE_SELECTION_PROBLEMS: Record<ShareSelectionProblem, string> = {
  noName: 'Geef je selectie een naam.',
  nothingChosen: 'Kies minstens één bewijsstuk.',
};
export const SHARE_SELECTION_SHARE = 'Delen';
export const SHARE_SELECTION_SHARE_LABEL = (name: string) => `Delen: ${name}`;

/** "5 onderdelen · 2 met bestand · 1 kort". */
export function shareSelectionSummary(selection: ShareSelection) {
  const count = selection.itemIds.length;
  const files = selection.fileIds.filter((id) => selection.itemIds.includes(id)).length;
  const brief = selection.briefIds.filter((id) => selection.itemIds.includes(id)).length;
  return [count === 1 ? '1 onderdeel' : `${count} onderdelen`, files ? `${files} met bestand` : null, brief ? `${brief} kort` : null]
    .filter(Boolean)
    .join(' · ');
}

// How much of a piece of evidence shows
export const SHARE_DETAIL_FULL = 'Uitgebreid';
export const SHARE_DETAIL_BRIEF = 'Kort';
export const SHARE_DETAIL_LABEL = 'Hoeveel laat je zien';
export const SHARE_DETAIL_EXPLAINED =
  'Kort: alleen titel, organisatie, periode en status. Uitgebreid: ook de beschrijving en vaardigheden. Een bestand gaat alleen mee als je dat aanzet.';

// The evidence to choose from
export const SHARE_VAULT_EMPTY_TITLE = 'Je kluis is nog leeg';
export const SHARE_VAULT_EMPTY = 'Voeg eerst bewijs toe, zoals een diploma, stage of project. Daarna kies je hier wat je deelt.';
export const SHARE_TO_VAULT = 'Naar je kluis';
export const SHARE_NOT_NEEDED = 'Niet nodig voor deze ontvanger';
export const SHARE_WITH_FILE = (count: number) => (count > 1 ? `Met de ${count} bestanden` : 'Met bestand');
export const SHARE_FILE_GOES = (name: string) => `Bestand ${name} meesturen`;

// The share screen
export const SHARE_QUICK = 'Snel delen';
export const SHARE_SCREEN_TITLE = 'Delen';
export const SHARE_QUICK_INTRO = 'Laat iemand een QR-code scannen of stuur een link. Het werkt meteen en stopt vanzelf.';
export const SHARE_WHAT = 'Wat deel je?';
export const SHARE_WHOLE = 'Je profiel';
export const SHARE_WHOLE_DETAIL = (count: number) => `${evidence(count)}, kort`;
export const SHARE_WHO = 'Met wie? (mag leeg)';
export const SHARE_WHO_PROMPT = 'Bijvoorbeeld: Sanne van Jumbo';
export const SHARE_EMAIL = 'E-mail';
export const SHARE_PHOTO = 'Je profielfoto';
export const SHARE_HOW_LONG = 'Hoe lang?';
export const SHARE_MAKE = 'Maak QR-code';
export const SHARE_QUICK_RECIPIENT = 'Snel gedeeld';
export const SHARE_QUICK_TITLE = (what: string) => `${what}, snel gedeeld`;
export const SHARE_SEES = 'Bekijk wat zij zien';
export const SHARE_MORE_OPTIONS = 'Meer opties';
export const SHARE_GOES = (items: number, files: number) =>
  files === 0 ? `Je deelt ${evidence(items)}.` : `Je deelt ${evidence(items)}, ${files} met bestand.`;
export const SHARE_ADJUST = 'Pas aan';
export const SHARE_ADJUST_HINT =
  'Zet aan wat ze mogen zien. Met bestand kunnen ze het bewijs zelf openen, zoals je cijferlijst of diploma.';
export const SHARE_EMPTY = 'Er is nog niets om te delen. Voeg eerst bewijs toe aan je kluis.';
export const SHARE_CHOOSE_SOMETHING = 'Kies minstens één bewijsstuk.';
export const SHARE_CHOOSE_SOMETHING_OR_DOCUMENT = 'Kies minstens één bewijsstuk, of je cv of brief.';
export const SHARE_OR_APPLICATION = 'Of een sollicitatie';
export const SHARE_APPLICATION_OPTION = (title: string) => `${title} · cv en brief`;
export const SHARE_SHOW_ALL_APPLICATIONS = (count: number) => `Toon alle ${count}`;
export const SHARE_APPLICATION = 'Cv en brief';
export const SHARE_APPLICATION_TITLE = (title: string, company: string) => `Sollicitatie ${title} bij ${company}`;
export const SHARE_DOCUMENTS_FAILED = 'Gedeeld, maar je cv of brief kon niet mee. Deel opnieuw vanuit Mijn sollicitatie als je ze erbij wilt.';
export const SHARE_MAKING_DOCUMENTS = 'Je cv en brief gaan mee…';

// Meer opties
export const SHARE_ORGANISATION = 'Organisatie';
export const SHARE_ORGANISATION_PROMPT = 'Bijvoorbeeld: Kade Consultancy';
export const SHARE_TITLE = 'Naam van wat je deelt';
export const SHARE_TITLE_PROMPT = 'Bijvoorbeeld: mijn cv voor Kade';
export const SHARE_PURPOSE = 'Waarvoor';
export const SHARE_PURPOSE_PROMPT = 'Bijvoorbeeld: sollicitatie Junior IT-consultant';
export const SHARE_ALLOWS_DOWNLOAD = 'Mag downloaden';
export const SHARE_DOWNLOAD_HINT =
  'Zet je dit aan, dan kan de ontvanger de bestanden bewaren. Bewaren kun je daarna niet meer terugdraaien. Staat het uit, dan kan de ontvanger alleen kijken; helemaal tegenhouden dat iemand een schermafbeelding maakt, kan geen enkele app.';

// Controleer en deel
export const SHARE_CHECK = 'Controleer en deel';
export const SHARE_CHECK_WHAT = 'Wat';
export const SHARE_CHECK_WHO = 'Met wie';
export const SHARE_CHECK_PURPOSE = 'Waarvoor';
export const SHARE_CHECK_UNTIL = 'Tot en met';
export const SHARE_CHECK_RIGHTS = 'Mag';
export const SHARE_CHECK_FILES = 'Bestanden';
export const SHARE_CHECK_ABOUT = 'Over jou';
export const SHARE_CHECK_FOOTER = 'Je ziet wanneer iemand kijkt, en je kunt het altijd pauzeren of intrekken.';
export const SHARE_CHECK_AYLA = 'Dat Ayla iets uit je kluis mag bekijken, betekent niet dat je het met anderen deelt. Delen doe je altijd hier, zelf.';
export const SHARE_FILES_NONE = 'Er gaan geen bestanden mee. Ze zien alleen wat er over je bewijs staat.';
export const SHARE_FILES_GOING = (names: string[]) => `Bestanden die ze kunnen openen: ${names.join(', ')}`;
export const SHARE_CONFIRM = 'Deel';
export const SHARE_SHARING = 'Bezig met delen…';
export const SHARE_CHECK_UNTIL_VALUE = (date: Date) => capitalised(longDay(date, true));
export const SHARE_CHECK_RIGHTS_VALUE = (allowsDownload: boolean) => (allowsDownload ? 'Bekijken en downloaden' : 'Alleen bekijken');
export function SHARE_CHECK_WHAT_VALUE(items: number, documents: { cv?: unknown; letter?: unknown } = {}) {
  const [cv, letter] = [Boolean(documents.cv), Boolean(documents.letter)];
  if (items > 0) {
    if (cv && letter) return `${evidence(items)}, je cv en je brief`;
    if (cv) return `${evidence(items)} en je cv`;
    return letter ? `${evidence(items)} en je brief` : evidence(items);
  }
  if (cv && letter) return 'Je cv en je brief';
  if (cv) return 'Je cv';
  return letter ? 'Je brief' : 'Je gegevens';
}

export function shareCheckWho(draft: ShareDraft) {
  return [draft.recipientName, draft.recipientOrganisation === draft.recipientName ? '' : draft.recipientOrganisation]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}

/** Whole sentences, so each one translates: h is the line under your name, e the e-mail address, p the profile photo. */
const ABOUT_YOU_LINES: Record<string, string> = {
  '': 'Naam',
  h: 'Naam en regel onder je naam',
  e: 'Naam en e-mail',
  p: 'Naam en profielfoto',
  he: 'Naam, regel onder je naam en e-mail',
  hp: 'Naam, regel onder je naam en profielfoto',
  ep: 'Naam, e-mail en profielfoto',
  hep: 'Naam, regel onder je naam, e-mail en profielfoto',
};

/** "Naam, e-mail en profielfoto": what of yourself goes along. */
export function shareCheckAbout(draft: ShareDraft) {
  const profile = draft.content.profile;
  const key = `${profile?.headline ? 'h' : ''}${profile?.email ? 'e' : ''}${profile?.showsPhoto ? 'p' : ''}`;
  return ABOUT_YOU_LINES[key] ?? ABOUT_YOU_LINES['']!;
}

// Shared: the code and the link
export const SHARE_SHARED = 'Gedeeld';
export const SHARE_SHARED_HINT = (recipient: string) => `Laat ${recipient} de QR-code scannen of stuur de link.`;
export const SHARE_QR_ALT = (recipient: string) => `QR-code voor ${recipient}`;
export const SHARE_LINK = 'Link';
export const SHARE_COPY = 'Kopieer link';
export const SHARE_COPIED = 'Gekopieerd';
export const SHARE_SEND_LINK = 'Stuur link';
export const SHARE_LOCAL_ONLY =
  'De webpagina draait nu alleen op deze computer. Zodra de site online staat, werkt de link ook voor anderen.';
export const SHARE_WAITING = 'Nog niet bekeken';
export const SHARE_LOOKED = (date: string, name: string | null) =>
  name ? `Bekeken door ${name} om ${clock(date)}` : `Bekeken om ${clock(date)}`;
export const SHARE_ENDS = (date: string) =>
  `Stopt vanzelf op ${new Date(date).toLocaleString(paveLocale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`;
export const SHARE_STOP = 'Stop met delen';
export const SHARE_STOPPED_TITLE = 'Gestopt met delen';
export const SHARE_STOPPED = 'De link en de QR-code werken niet meer. Wie ze nu opent, ziet niets van je.';
export const SHARE_AGAIN = 'Opnieuw delen';
export const SHARE_SHOW = 'Bekijk wat je deelt';

// One share
export const SHARE_MANAGE = 'Beheren';
export const SHARE_PAUSE = 'Pauzeer';
export const SHARE_RESUME = 'Hervat';
export const SHARE_EXTEND = 'Verleng';
export const SHARE_EXTEND_BY = (days: number) => `+ ${SHARE_DAYS_TITLE(days)}`;
export const SHARE_REVOKE = 'Intrekken';
export const SHARE_REVOKE_QUESTION = (recipient: string) => `Delen met ${recipient} intrekken?`;
export const SHARE_REVOKE_HINT =
  'De link werkt dan niet meer, ook niet als je opnieuw deelt. Wat de ontvanger al heeft gedownload, kan PAVE niet terughalen.';
export const SHARE_PREVIEW = 'Zo ziet de ontvanger het';
export const SHARE_PREVIEW_LABEL = 'Voorbeeld: zo ziet de ontvanger je gegevens op de webpagina.';
export const SHARE_LOOKS_TITLE = 'Wie keek er';
export const SHARE_NO_LOOKS = 'Nog niemand heeft gekeken.';
export const SHARE_LOOK_UNCHECKED = 'Een naam die de bezoeker zelf heeft ingevuld, niet gecontroleerd.';
export const SHARE_ENDS_SOON = 'Verloopt binnen een dag. Verlengen?';
export const SHARE_GONE_TITLE = 'Niet meer gevonden';
export const SHARE_GONE = 'Dit staat niet meer in je lijst.';
export const SHARE_PICK_TITLE = 'Kies wat je wilt zien';
export const SHARE_ENDED_NOTE: Record<'revoked' | 'expired', string> = {
  revoked: 'Je hebt dit ingetrokken. De link werkt niet meer en wat erbij bewaard was, is gewist.',
  expired: 'Dit is verlopen. De link werkt niet meer.',
};

export function shareLookText(look: ShareLook) {
  const who = [look.viewerName, look.viewerOrganisation].map((part) => part?.trim()).filter(Boolean).join(', ');
  const what = look.action === 'download' ? 'Gedownload' : 'Bekeken';
  return who ? `${what} door ${who}` : what;
}

// What the recipient sees
export const SHARE_RECIPIENT_FOR = (draft: Pick<ShareDraft, 'recipientName' | 'allowsDownload'>, remaining: string) =>
  `Gedeeld met ${draft.recipientName} · ${remaining.toLowerCase()} · ${draft.allowsDownload ? 'mag downloaden' : 'alleen bekijken'}`;
export const SHARE_RECIPIENT_FILES = 'Bestanden';
export const SHARE_RECIPIENT_PDF = 'pdf';
export const SHARE_RECIPIENT_NO_ITEMS = 'Dit bewijs staat niet meer in je kluis, dus de ontvanger ziet het niet.';
export const SHARE_RECIPIENT_FOOTER =
  'Geverifieerd betekent: bevestigd door de organisatie zelf, in PAVE. Niet geverifieerd is zelf toegevoegd. Bestanden open je alleen zolang er gedeeld wordt.';

// Wie keek er
export const SHARE_REPORT = 'Wie keek er';
export const SHARE_REPORT_HINT = 'Wie wat van je zag en wanneer, en wat nog te zien is.';
export const SHARE_REPORT_ACTIVE = 'Nu gedeeld';
export const SHARE_REPORT_VIEWS = 'Bekeken';
export const SHARE_REPORT_DOWNLOADS = 'Gedownload';
export const SHARE_REPORT_INTRO =
  'Iedere keer dat iemand iets opende wat je deelde, de afgelopen 30 dagen. Wat nog te zien is, stop je hier in één klik.';
export const SHARE_REPORT_EMPTY_TITLE = 'Nog niemand keek';
export const SHARE_REPORT_EMPTY = 'Zodra iemand opent wat je deelde, zie je hier wie, wat en wanneer.';
export const SHARE_REPORT_STILL_VISIBLE = 'Nog te zien';
export const SHARE_REPORT_STOP = 'Stop';
export const SHARE_REPORT_STOP_QUESTION = 'Stoppen met delen?';
export const SHARE_REPORT_STOP_LABEL = (who: string) => `Stop delen met ${who}`;
export const SHARE_REPORT_STOP_HINT = (who: string) =>
  `${who} kan het daarna niet meer openen. Wat al gedownload is, kan PAVE niet terughalen.`;
export const SHARE_REPORT_WHAT = (downloaded: boolean, title: string) => (downloaded ? `Downloadde je cv of brief · ${title}` : `Bekeek ${title}`);
export const SHARE_REPORT_SAID = (recipient: string) => `Noemde zichzelf zo; je deelde dit met ${recipient}.`;
export function SHARE_REPORT_UNTIL(date: string, looks: number) {
  if (looks === 0) return `Tot ${longDay(date)} · nog niet bekeken`;
  return looks === 1 ? `Tot ${longDay(date)} · 1 keer bekeken` : `Tot ${longDay(date)} · ${looks} keer bekeken`;
}
export const SHARE_REPORT_TIME = (date: string) => clock(date);

export function shareReportDay(start: string, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - new Date(start).getTime()) / 86_400_000);
  if (days === 0) return 'Vandaag';
  if (days === 1) return 'Gisteren';
  return capitalised(longDay(start, true));
}

// Zo gaan we met je gegevens om
export const SHARE_PRIVACY = 'Zo gaan we met je gegevens om';
export const SHARE_PRIVACY_TEXT: { title: string; text: string }[] = [
  { title: 'Wat delen betekent', text: 'De ontvanger krijgt tijdelijk toegang tot alleen wat jij aanzet. Na de einddatum, na pauzeren of na intrekken ziet de ontvanger niets meer.' },
  { title: 'Wat de ontvanger mag', text: 'Kijken, en alleen als jij het toestaat ook je cv en brief downloaden. Een download kan PAVE niet terughalen.' },
  { title: 'Wat er bewaard blijft', text: 'Je bewijs blijft in je kluis; de ontvanger ziet het zoals het daar nu staat. Wat je apart deelt, zoals je cv, wist PAVE zodra delen stopt.' },
  { title: 'Wie er keek', text: 'Elke keer dat iemand kijkt of downloadt, zie je dat in het logboek. Een naam die een bezoeker invult, controleren we niet.' },
  { title: 'Ayla en delen zijn twee dingen', text: SHARE_CHECK_AYLA },
  { title: 'Wie PAVE maakt', text: 'PAVE is een prototype van een Fontys-studententeam voor Npuls en SURF, geen bestaand product. Gebruik voorbeeldgegevens, geen echte persoonsgegevens.' },
];

// Mijn beursdag
export const SHARE_FAIR_DAY = 'Mijn beursdag';
export const SHARE_FAIR_DAY_HINT = 'Waar je solliciteerde op de beurs en wie je uitnodigde';
export const SHARE_FAIR_INVITATIONS = 'Uitnodigingen';
export const SHARE_FAIR_LEFT = 'Hier liet je je kaartje achter';
export const SHARE_FAIR_EMPTY = 'Nog niets van de beurs';
export const SHARE_FAIR_EMPTY_HINT =
  'Scan op de beurs een stand of een poster met PAVE op je iPhone en laat je kaartje achter. Alles van je beursdag komt hier.';
export const SHARE_FAIR_TO_FAIR = 'Bekijk de banenbeurs';
export const SHARE_FAIR_OPEN_EMPLOYER = (employer: string) => `Bekijk ${employer}`;
export const SHARE_FAIR_WITH_PROFILE = 'Je profiel ging mee. Stoppen kan hier bij Profiel, onder Nu gedeeld.';
export const SHARE_FAIR_LEFT_ON = (date: string) => `Achtergelaten op ${longDay(date)}`;
export const SHARE_FAIR_TODAY = (now = new Date()) => capitalised(longDay(now, true));

export function shareFairStatus(application: Pick<FairApplication, 'status' | 'answer'>) {
  if (application.status === 'invited') {
    if (application.answer === 'accepted') return 'Je komt';
    return application.answer === 'declined' ? 'Afgezegd' : 'Uitgenodigd';
  }
  return application.status === 'declined' ? 'Niet gekozen' : 'Achtergelaten';
}

export const SHARE_RECIPIENT_VERIFIED = 'Geverifieerd';
export const SHARE_RECIPIENT_NOT_VERIFIED = 'Niet geverifieerd';
export const SHARE_HEADLINE = 'Regel onder je naam';
export const SHARE_HEADLINE_PROMPT = 'Bijvoorbeeld: student HBO-ICT';
