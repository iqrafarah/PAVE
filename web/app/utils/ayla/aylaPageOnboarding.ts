export interface PageOnboardingStep {
  title: string;
  text: string;
  target: string | null;
  optional?: boolean;
}

export interface PageOnboarding {
  id: string;
  path: string;
  steps: readonly PageOnboardingStep[];
}

export const PAGE_ONBOARDING_MESSAGES = {
  finish: 'Klaar',
  restartNote: 'Ook de uitleg bij elke pagina wordt opnieuw beschikbaar.',
  loadFailed: 'De uitleg bij deze pagina kon niet worden geladen. Probeer het opnieuw.',
  saveFailed: 'Je browser kon niet onthouden welke pagina-uitleg je al hebt gezien. Probeer het opnieuw.',
} as const;

export const PAGE_ONBOARDING: readonly PageOnboarding[] = [
  { id: 'vault', path: '/kluis', steps: [
    { title: 'Je bewijs op één plek', text: 'In je Kluis verzamel je wat laat zien wat je kunt: bijvoorbeeld diploma’s, certificaten, projecten en werkervaring. Open een bewijsstuk om de gegevens en bestanden te bekijken.', target: null },
    { title: 'Orden je bewijs met mappen', text: 'Mappen houden je bewijs overzichtelijk. Open een map om alleen het bewijs daarin te zien. Je kunt ook zelf mappen aanmaken en bewijs naar een andere map verplaatsen.', target: 'vault-folders' },
    { title: 'Bewijs toevoegen', text: 'Open Toevoegen en kies Item toevoegen om een bewijsstuk vast te leggen. Kies Map aanmaken als je eerst een nieuwe map wilt maken.', target: 'vault-add' },
    { title: 'Vind je bewijs terug', text: 'Met Status en Bron beperk je de lijst. Volgorde bepaalt hoe je bewijs wordt gesorteerd. Gebruik het vergrootglas om te zoeken en wissel tussen tegels en een lijst.', target: 'vault-filters' },
  ] },
  { id: 'vacancies', path: '/vacatures', steps: [
    { title: 'Vind je volgende kans', text: 'Op deze pagina komen gevonden vacatures, je bewaarde vacatures en je sollicitaties bij elkaar. AYLA kan helpen zoeken naar werk dat bij je past.', target: null },
    { title: 'Gevonden, bewaard en gesolliciteerd', text: 'Wissel tussen Gevonden, Bewaard en Sollicitaties. Zo houd je de vacatures die je verkent apart van de kansen die je bewaart en de sollicitaties die je al bent gestart.', target: 'vacancies-tabs' },
    { title: 'Zoeken met AYLA', text: 'Vertel AYLA welk werk je zoekt en waar je wilt werken. De gevonden vacatures verschijnen bij Gevonden. Je kunt je wensen daarna verfijnen in het gesprek.', target: 'vacancies-search', optional: true },
    { title: 'Open een vacature', text: 'Open een vacature om de functie te bekijken, hem te bewaren of een sollicitatie te beginnen. Bij Sollicitaties volg je de voortgang van je sollicitaties.', target: 'vacancies-results' },
  ] },
  { id: 'plan', path: '/plan', steps: [
    { title: 'Van doel naar stappen', text: 'Maak een plan voor iets dat je wilt bereiken, zoals een opleiding starten of solliciteren. In een plan verzamel je de stappen die je daarvoor wilt zetten.', target: null },
    { title: 'Een nieuw plan maken', text: 'Met Nieuw plan geef je je doel een naam en beschrijf je wat je wilt bereiken. Daarna kun je zelf stappen toevoegen of AYLA om suggesties vragen.', target: 'plan-new', optional: true },
    { title: 'Je plannen volgen', text: 'Open een plan om de stappen te bekijken en af te vinken. Lopende plannen staan bovenaan. Afgeronde plannen vind je onder Voltooid, zodat je kunt terugzien wat je hebt bereikt.', target: 'plan-list' },
    { title: 'Hulp bij je volgende stap', text: 'De chatbalk hoort bij deze pagina. Vraag AYLA om je doel kleiner te maken, stappen voor te stellen of met je mee te denken als je vastloopt.', target: 'ayla-composer' },
  ] },
  { id: 'messages', path: '/berichten', steps: [
    { title: 'Je e-mailgesprekken', text: 'Hier stuur en ontvang je e-mails van werkgevers en sollicitanten. Je gesprekken staan bij elkaar, zodat je afspraken en vragen over sollicitaties makkelijk terugvindt.', target: null },
    { title: 'Koppel je e-mailaccount', text: 'Koppel eerst je e-mailaccount om je berichten te ontvangen en te kunnen versturen. De knop begeleidt je bij het koppelen.', target: 'messages-connect', optional: true },
    { title: 'Een nieuw bericht sturen', text: 'Met de plus schrijf je een nieuwe e-mail. Vul de ontvanger, het onderwerp en je bericht in. Controleer je tekst en eventuele bijlagen voordat je verstuurt.', target: 'messages-compose', optional: true },
    { title: 'Zoek een gesprek', text: 'Zoek in je gesprekken en open een bericht om verder te lezen en te antwoorden. Belangrijke gesprekken kun je vastzetten zodat je ze snel terugvindt.', target: 'messages-search', optional: true },
    { title: 'Meer opties voor je berichten', text: 'Onder de drie puntjes kun je alle berichten als gelezen markeren, recent verwijderde berichten bekijken en je e-mailaccount beheren.', target: 'messages-more', optional: true },
  ] },
  { id: 'profile', path: '/profiel', steps: [
    { title: 'Jij bepaalt wat je deelt', text: 'Op je Profiel kies je welke gegevens je aan iemand laat zien. Je deelt alleen wat past bij die ontvanger, bijvoorbeeld een werkgever of een opleiding.', target: null },
    { title: 'Je profiel delen', text: 'Je profielkaart geeft een overzicht van jezelf. Via delen kies je welke informatie je wilt meesturen en met wie je die deelt.', target: 'profile-card' },
    { title: 'Bewaar een selectie', text: 'Stel een selectie samen voor een bepaald doel of een bepaalde ontvanger. Je kunt die later aanpassen en opnieuw delen, zonder steeds alles opnieuw te kiezen.', target: 'profile-selections', optional: true },
    { title: 'Houd grip op wat je deelt', text: 'Bij je gedeelde gegevens zie je wat nog toegankelijk is. Open een gedeeld profiel om het te beheren. Via Wie keek er zie je wie jouw gedeelde gegevens heeft bekeken.', target: 'profile-sharing' },
  ] },
  { id: 'settings', path: '/instellingen', steps: [
    { title: 'Maak PAVE passend voor jou', text: 'Hier beheer je je account en je voorkeuren. Open een onderdeel om de bijbehorende instellingen te bekijken en aan te passen.', target: null },
    { title: 'Je account', text: 'Via je accountkaart bekijk je je gegevens en pas je je naam of foto aan. Je vindt daar ook de knop om uit te loggen.', target: 'settings-account' },
    { title: 'Weergave en voorkeuren', text: 'Onder Algemeen pas je de weergave en taal aan, beheer je meldingen en bekijk je je ingelogde apparaten. Uitleg opnieuw bekijken start ook de pagina-uitleg opnieuw.', target: 'settings-general' },
    { title: 'AYLA en je privacy', text: 'Bekijk wat AYLA over je onthoudt en beheer je privacykeuzes. Onder Je gegevens bepaal je hoe lang je chats bewaard blijven en vind je het archief.', target: 'settings-privacy' },
  ] },
  { id: 'notifications', path: '/meldingen', steps: [
    { title: 'Wat je aandacht nodig heeft', text: 'Hier vind je updates over gesprekken, werk en bewijs. Open een melding om te lezen wat er is gebeurd of welke actie je kunt uitvoeren.', target: null },
    { title: 'Zoek en filter je meldingen', text: 'Gebruik de zoekbalk of kies Alles, Werk of Bewijs. Zo vind je sneller de melding die je zoekt.', target: 'notifications-filters' },
    { title: 'Open een melding', text: 'Een melding kan een gesprek openen, informatie over werk tonen of je laten reageren op een verzoek over bewijs. Een geopende melding wordt als gelezen gemarkeerd.', target: 'notifications-list' },
    { title: 'Je meldingen beheren', text: 'Via de drie puntjes kun je alle meldingen als gelezen markeren en recent verwijderde meldingen terugvinden.', target: 'notifications-more' },
  ] },
];

export function pageOnboardingFor(path: string) {
  return PAGE_ONBOARDING.find((page) => page.path === path.replace(/\/$/, ''));
}

export function readSeenPageOnboarding(value: unknown): string[] | null {
  if (!value || typeof value !== 'object') return null;
  const saved = value as Record<string, unknown>;
  if (saved.version !== 1 || !Array.isArray(saved.seen) || saved.seen.some((id) => typeof id !== 'string')) return null;
  return [...new Set(saved.seen.filter((id) => PAGE_ONBOARDING.some((page) => page.id === id)))];
}
