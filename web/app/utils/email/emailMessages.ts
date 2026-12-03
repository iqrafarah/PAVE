import type { EmailErrorCode } from '#shared/types/email';

// E-mail in Berichten, its own place in the menu (iOS MessagesScreen, EmailAccountsScreen, EmailThreadScreen,
// EmailComposeSheet; docs/ui-teksten.md). Meldingen keeps only what PAVE tells you.

export const EMAIL_KIND_TITLE = 'E-mail';
export const EMAIL_YOU = 'Jij';
export const EMAIL_NO_SUBJECT = 'Geen onderwerp';

// The Berichten page.
export const MESSAGES_PATH = '/berichten';
export const MESSAGES_TITLE = 'Berichten';
export const MESSAGES_SEARCH = 'Zoek in berichten';
export const MESSAGES_LIST = 'Lijst met gesprekken';
export const MESSAGES_EMPTY_TITLE = 'Geen berichten';
export const MESSAGES_EMPTY_MESSAGE = 'E-mails van mensen die je kent staan hier. Begin een gesprek via Nieuw bericht.';
export const MESSAGES_NO_ACCOUNT_TITLE = 'Je e-mail in PAVE';
export const MESSAGES_NO_ACCOUNT_MESSAGE = 'Koppel iCloud Mail en beantwoord e-mails als een chat.';
export const MESSAGES_CONNECT = 'Koppel iCloud Mail';
export const MESSAGES_NONE_FOUND_TITLE = 'Niets gevonden';
export const MESSAGES_NONE_FOUND_MESSAGE = 'Probeer een andere zoekterm.';
export const MESSAGES_PICK_TITLE = 'Kies een gesprek';
export const MESSAGES_PICK_MESSAGE = 'Kies links een gesprek om het hier te lezen.';
export const MESSAGES_MARK_ALL_READ = 'Alles als gelezen markeren';
export const MESSAGES_UNAVAILABLE = 'E-mail is nu niet beschikbaar in PAVE.';

// The toolbar.
export const EMAIL_NEW_MESSAGE = 'Nieuw bericht';
export const EMAIL_ACCOUNT_BUTTON = 'E-mailaccount';

// Connecting and disconnecting.
export const EMAIL_ACCOUNT_TITLE = 'E-mail';
export const EMAIL_CONNECT_TITLE = 'iCloud Mail koppelen';
export const EMAIL_CONNECT_HEADER = 'Je iCloud-e-mailadres en een app-specifiek wachtwoord';
export const EMAIL_WHICH_TITLE = 'Welke e-mails zie je?';
export const EMAIL_WHICH_MESSAGE =
  'Je ziet mail die aan jou is gestuurd en gesprekken met mensen die je kent. Nieuwsbrieven en automatische berichten komen er niet in.';
export const EMAIL_PRIVACY =
  'PAVE haalt je e-mail live op bij iCloud en bewaart je e-mails niet. Je app-specifieke wachtwoord wordt versleuteld opgeslagen, zodat PAVE je e-mail ook in de browser kan ophalen. Als je ontkoppelt, wordt het gewist.';
export const EMAIL_PROVIDER = 'iCloud Mail';
export const EMAIL_ADDRESS = 'E-mailadres';
export const EMAIL_PASSWORD = 'App-specifiek wachtwoord';
export const EMAIL_PASSWORD_HELP =
  'Je doet dit maar één keer. Gebruik niet je gewone Apple-wachtwoord. Maak bij account.apple.com › Inloggen en beveiliging › App-specifieke wachtwoorden een nieuw wachtwoord voor PAVE en plak het hier.';
export const EMAIL_APPLE_LINK = 'Ga naar account.apple.com';
export const EMAIL_CONNECT = 'Koppelen';
export const EMAIL_CONNECTING = 'Bezig…';
export const EMAIL_CONNECTED = 'Gekoppeld';
export const EMAIL_DISCONNECT = 'Ontkoppelen';
export const EMAIL_DISCONNECT_TITLE = 'Ontkoppelen?';
export const EMAIL_DISCONNECT_MESSAGE =
  'PAVE wist je wachtwoord. Je e-mails blijven gewoon in je mailbox. Trek het app-specifieke wachtwoord ook in bij account.apple.com als je het niet meer gebruikt.';
export const EMAIL_NOT_ICLOUD_OUTLOOK =
  'Dit is een Hotmail- of Outlook-adres. PAVE werkt alleen met iCloud Mail: vul je iCloud-adres in en stuur je Outlook daarheen door.';
export const EMAIL_NOT_ICLOUD_GMAIL =
  'Dit is een Gmail-adres. PAVE werkt alleen met iCloud Mail: vul je iCloud-adres in en stuur je Gmail daarheen door.';
export const EMAIL_FORWARD_TITLE = 'Gebruik je Gmail of Outlook?';
export const EMAIL_FORWARD_HELP =
  'PAVE leest alleen iCloud Mail. Laat Gmail of Outlook je e-mail doorsturen naar je iCloud-adres, dan zie je die ook hier. Gmail stuurt eerst een code naar iCloud ter bevestiging.';
export const EMAIL_FORWARD_GMAIL = 'Doorsturen in Gmail';
export const EMAIL_FORWARD_OUTLOOK = 'Doorsturen in Outlook';
export const EMAIL_OTHER_TITLE = 'Je andere adressen';
export const EMAIL_OTHER_HELP =
  'Stuur je Gmail of Outlook door naar iCloud? Zet dat adres hier. Dan zie je alle mail die daar binnenkomt, en gaan je antwoorden niet naar jezelf.';
export const EMAIL_OTHER_LABEL = 'Ander e-mailadres';
export const EMAIL_OTHER_ADD = 'Voeg toe';
export const EMAIL_OTHER_REMOVE = 'Verwijder';
export const EMAIL_OTHER_INVALID = 'Dit is geen geldig e-mailadres.';
export const EMAIL_OTHER_IS_ICLOUD = 'Dit is je iCloud-adres zelf.';
export const EMAIL_OTHER_TOO_MANY = 'Je kunt maximaal vijf andere adressen toevoegen.';
export const EMAIL_SENT_NOT_SAVED =
  'Je bericht is verstuurd, maar iCloud heeft het niet in Verzonden gezet. Daarom zie je het hier straks niet meer.';
export const EMAIL_NOT_ICLOUD = 'PAVE werkt alleen met iCloud Mail: een @icloud.com-, @me.com- of @mac.com-adres.';

// A conversation.
export const EMAIL_LOADING = 'Laden…';
export const EMAIL_MESSAGE_LOADING = 'Bericht wordt geladen';
export const EMAIL_THREAD_NOT_FOUND_TITLE = 'Gesprek niet gevonden';
export const EMAIL_THREAD_NOT_FOUND_MESSAGE = 'Het staat niet meer in je mailbox.';
export const EMAIL_SENT_LABEL = 'Verstuurd';
export const EMAIL_TODAY = (time: string) => `Vandaag ${time}`;
export const EMAIL_YESTERDAY = (time: string) => `Gisteren ${time}`;
export const EMAIL_REPLY_ALL = 'Aan iedereen';
export const EMAIL_REPLY_ONLY = (name: string) => `Alleen aan ${name}`;
export const EMAIL_TO = (names: string) => `Aan: ${names}`;
export const EMAIL_MESSAGE_PLACEHOLDER = 'Bericht';
export const EMAIL_ADD_ATTACHMENT = 'Bijlage toevoegen';
export const EMAIL_REMOVE_ATTACHMENT = (name: string) => `${name} weghalen`;
export const EMAIL_REPLY_FAILED = 'Je antwoord kon niet worden verstuurd. Probeer opnieuw.';
export const EMAIL_DELETE_THREAD = 'Gesprek verwijderen';
export const EMAIL_DELETE_TITLE = 'Dit gesprek verwijderen?';
export const EMAIL_DELETE_MESSAGE = 'Het gaat naar de prullenmand van je iCloud-mailbox. Daar kun je het in Mail nog terugzetten.';
export const EMAIL_DELETE = 'Verwijderen';
export const EMAIL_DELETED = 'Gesprek verwijderd';
export const EMAIL_DELETE_FAILED = 'Het gesprek kon niet worden verwijderd. Probeer het opnieuw.';
export const EMAIL_BACK = 'Terug naar berichten';
export const EMAIL_ATTACHMENT_OPEN = (name: string) => `${name} openen`;

// A new message.
export const EMAIL_COMPOSE_TITLE = 'Nieuw bericht';
export const EMAIL_COMPOSE_TO = 'Aan';
export const EMAIL_COMPOSE_TO_HINT = 'Meerdere adressen scheid je met een komma.';
export const EMAIL_COMPOSE_SUBJECT = 'Onderwerp';
export const EMAIL_COMPOSE_BODY = 'Je bericht';
export const EMAIL_COMPOSE_FROM = (address: string) => `Je verstuurt vanaf ${address}.`;
export const EMAIL_COMPOSE_SEND = 'Verstuur';
export const EMAIL_COMPOSE_SENDING = 'Bezig…';
export const EMAIL_COMPOSE_FAILED = 'Je bericht kon niet worden verstuurd. Probeer opnieuw.';
export const EMAIL_COMPOSE_MISSING_TO = 'Vul minstens één geldig e-mailadres in.';
export const EMAIL_COMPOSE_MISSING_TEXT = 'Schrijf een bericht of voeg een bijlage toe.';
export const EMAIL_DISCARD_TITLE = 'Bericht weggooien?';
export const EMAIL_DISCARD = 'Weggooien';
export const EMAIL_DISCARD_KEEP = 'Verder met schrijven';
export const EMAIL_TOO_LARGE = 'De bijlagen zijn samen te groot. Je kunt tot 15 MB versturen.';

/** Why it did not work, in words (iOS EmailError). */
export const EMAIL_ERRORS: Record<EmailErrorCode, string> = {
  not_signed_in: 'Log opnieuw in om je e-mail te zien.',
  not_configured: 'E-mail in PAVE is nog niet beschikbaar op deze server.',
  not_connected: 'Er is geen e-mailaccount gekoppeld.',
  not_icloud: EMAIL_NOT_ICLOUD,
  wrong_password: 'Het e-mailadres of het app-specifieke wachtwoord klopt niet.',
  expired: 'Je toegang tot je e-mail is verlopen. Koppel je account opnieuw.',
  network: 'Je e-mail kon niet worden opgehaald. Controleer je internetverbinding en probeer opnieuw.',
  server: 'Er ging iets mis bij je e-mailprovider. Probeer het zo opnieuw.',
  too_large: EMAIL_TOO_LARGE,
  invalid: 'Er klopt iets niet in wat je invulde. Controleer het en probeer opnieuw.',
  not_found: 'Dit staat niet meer in je mailbox.',
  gone_for_good: 'Dit gesprek staat niet meer in de prullenmand van iCloud. Het is definitief verwijderd en kan niet meer terug.',
};

// A conversation as on iOS (EmailThreadScreen, EmailBubbles, EmailReplyField).
export const EMAIL_MORE = 'Meer';
export const EMAIL_PERSON_OPEN = (names: string) => `${names}, bekijk gedeelde foto's en bestanden`;
export const EMAIL_LOCKED_THREAD = 'Vergrendeld gesprek';
export const EMAIL_MUTED = 'Gedempt';
export const EMAIL_MENU_SUMMARIZE = 'Laat Ayla samenvatten';
export const EMAIL_MENU_SUGGEST = 'Laat Ayla een antwoord voorstellen';
export const EMAIL_ADD_PERSON = 'Iemand toevoegen';
export const EMAIL_FORWARD = 'Doorsturen';
export const EMAIL_FORWARD_THREAD = 'Gesprek doorsturen';
export const EMAIL_MUTE = 'Dempen';
export const EMAIL_UNMUTE = 'Dempen opheffen';
export const EMAIL_LOCK = 'Vergrendelen';
export const EMAIL_UNLOCK = 'Ontgrendelen';
export const EMAIL_LOCK_TITLE = 'Gesprek vergrendelen';
export const EMAIL_REPLY = 'Antwoord';
export const EMAIL_REPLY_ALL_ACTION = 'Allen antwoorden';
export const EMAIL_COPY = 'Kopiëren';
export const EMAIL_SHOW_FORMATTED = 'Bekijk opgemaakt';
export const EMAIL_OPEN = 'Openen';
export const EMAIL_SAVE_TO_VAULT = 'Bewaar in kluis';
export const EMAIL_DELETE_ONE_TITLE = 'Dit bericht verwijderen?';
export const EMAIL_MESSAGE_ACTIONS = 'Acties voor dit bericht';
export const EMAIL_PHOTO = (name: string) => `Foto ${name}`;
export const EMAIL_FORWARDED = 'Doorgestuurd';
export const EMAIL_JOINED = (name: string) => `${name} doet mee aan het gesprek`;
export const EMAIL_YOU_ADDED = (names: string) => `Jij hebt ${names} toegevoegd`;
export const EMAIL_SOMEONE_ADDED = (who: string, names: string) => `${who} heeft ${names} toegevoegd`;

// The reply field.
export const EMAIL_ATTACH_PHOTOS = "Foto's";
export const EMAIL_ATTACH_FILE = 'Bestand';
export const EMAIL_ATTACH_VAULT = 'Uit kluis halen';
export const EMAIL_DICTATE = 'Inspreken';
export const EMAIL_DICTATE_STOP = 'Stop met inspreken';
export const EMAIL_ASK_AYLA = 'Vraag Ayla';
export const EMAIL_AYLA_IMPROVE = 'Beter formuleren met Ayla';
export const EMAIL_AYLA_SUGGEST = 'Stel een antwoord voor';
export const EMAIL_AYLA_SUMMARIZE = 'Vat samen';
export const EMAIL_AYLA_BUSY = 'Ayla is bezig';
export const EMAIL_AYLA_WRITING = 'Ayla schrijft een antwoord…';
export const EMAIL_REPLY_TO = (names: string) => `Antwoord aan ${names}`;
export const EMAIL_TO_EVERYONE = 'Aan: iedereen';
export const EMAIL_CHANGE_RECIPIENTS = (names: string) => `Antwoord aan ${names}, wijzigen`;
export const EMAIL_BACK_TO_EVERYONE = 'Terug naar antwoorden aan iedereen';
export const EMAIL_ADDED_PERSON = (name: string) => `+ ${name}`;
export const EMAIL_NOT_ADDING = (name: string) => `${name} niet toevoegen`;
export const EMAIL_SEND_HISTORY = 'Eerdere berichten meesturen';
export const EMAIL_SEND_HISTORY_HINT = 'Zo kunnen de mensen die je toevoegt teruglezen waar het over ging.';

// Ayla's help with a mail (iOS EmailAylaHelp).
export const EMAIL_AYLA_SUMMARY_TITLE = 'Samenvatting van Ayla';
export const EMAIL_AYLA_SUMMARY_CLOSE = 'Samenvatting sluiten';
export const EMAIL_AYLA_MISTAKES = 'Ayla kan fouten maken.';
export const EMAIL_AYLA_CONSENT_TITLE = 'De mail aan Ayla laten zien?';
export const EMAIL_AYLA_CONSENT_MESSAGE =
  'Hiervoor gaat de tekst van dit gesprek naar Ayla, met de namen en adressen erin. Ze gebruikt hem alleen hiervoor; er komt geen chat van bij je chats. Ayla kan fouten maken, dus lees na wat ze schrijft.';
export const EMAIL_AYLA_FAILED = 'Ayla kon nu niet helpen. Probeer het opnieuw.';
export const EMAIL_AYLA_NO_TEXT = 'Deze mail heeft geen tekst voor Ayla.';
export const EMAIL_AYLA_NO_ANSWER = 'Ayla gaf geen antwoord. Probeer het opnieuw.';

// Locking (iOS EmailLockGate).
export const EMAIL_PIN_ENTER = 'Typ je pincode om dit gesprek te openen.';

// Someone added (iOS EmailAddPersonSheet).
export const EMAIL_ADD_PERSON_PLACEHOLDER = 'naam@voorbeeld.nl';
export const EMAIL_ADD_PERSON_NOTE = 'Ze krijgen je volgende antwoord in Cc en zitten daarna in het gesprek.';
export const EMAIL_ADD = 'Voeg toe';

// Their page (iOS EmailPersonScreen).
export const EMAIL_PEOPLE_COUNT = (count: number) => `${count} mensen`;
export const EMAIL_PEOPLE = 'Mensen';
export const EMAIL_PHOTOS = "Foto's";
export const EMAIL_PHOTOS_LOADING = "Foto's laden…";
export const EMAIL_NO_PHOTOS = "Nog geen foto's gedeeld.";
export const EMAIL_FILES = 'Bestanden';
export const EMAIL_FILES_LOADING = 'Bestanden laden…';
export const EMAIL_NO_FILES = 'Nog geen bestanden gedeeld.';
export const EMAIL_CONVERSATIONS = 'Gesprekken';
export const EMAIL_INFO = 'Info';

// Forwarding (iOS EmailComposeSheet).
export const EMAIL_FORWARDED_MESSAGE = 'Doorgestuurd bericht';
export const EMAIL_FORWARDED_THREAD = (count: number) => `Doorgestuurd gesprek · ${count} berichten`;
export const EMAIL_ATTACHMENTS_ONE = '1 bijlage';
export const EMAIL_ATTACHMENTS_MANY = (count: number) => `${count} bijlagen`;
export const EMAIL_NOTE_OPTIONAL = 'Je bericht (mag leeg)';

// From the vault (iOS EmailVaultPicker).
export const EMAIL_VAULT_EMPTY_TITLE = 'Geen bestanden in je kluis';
export const EMAIL_VAULT_EMPTY_MESSAGE = 'Voeg eerst bewijs met een document toe aan je kluis.';
export const EMAIL_VAULT_ADD = (count: number) => (count ? `Voeg toe (${count})` : 'Voeg toe');
export const EMAIL_VAULT_FILES = (kind: string, count: number) => `${kind} · ${count} ${count === 1 ? 'bestand' : 'bestanden'}`;
export const EMAIL_VAULT_FAILED = (name: string) => `${name} kon niet uit je kluis worden gehaald. Probeer het opnieuw.`;

// The list (iOS MessagesScreen, EmailPinnedGrid).
export const EMAIL_PIN = 'Vastzetten';
export const EMAIL_UNPIN = 'Losmaken';
export const EMAIL_MARK_READ = 'Markeer als gelezen';
export const EMAIL_PINNED = 'Vastgezet gesprek';
export const EMAIL_RECENTLY_DELETED = 'Recent verwijderd';
export const EMAIL_RESTORE = 'Zet terug';
export const EMAIL_RESTORE_FAILED = 'Het gesprek kon niet worden teruggezet. Probeer het opnieuw.';
export const EMAIL_TRASH_INTRO = 'Verwijderde gesprekken blijven 7 dagen staan. Daarna kun je ze alleen nog in Mail terugzetten.';
export const EMAIL_TRASH_EMPTY_MESSAGE = 'Gesprekken die je verwijdert, staan hier nog een week.';
export const EMAIL_RECENTLY_DELETED_COUNT = (count: number) => `Recent verwijderd (${count})`;
