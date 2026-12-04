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
    { title: 'Je Kluis', text: 'De Kluis is je eigen plek voor bewijs: diploma’s, certificaten, projecten en werkervaring. Open een bewijsstuk om het te bekijken.', target: null },
    { title: 'Mappen', text: 'Met mappen houd je overzicht. Open een map om alleen dat bewijs te zien. Een bewijsstuk verplaats je naar een andere map.', target: 'vault-folders' },
    { title: 'Bewijs toevoegen', text: 'Tik op Toevoegen voor een nieuw bewijsstuk. Ayla kan de gegevens voor je invullen. Kies Map aanmaken voor een nieuwe map.', target: 'vault-add' },
    { title: 'Terugvinden', text: 'Filter op Status en Bron, kies de volgorde, zoek met het vergrootglas of wissel tussen tegels en lijst.', target: 'vault-filters' },
  ] },
  { id: 'vacancies', path: '/vacatures', steps: [
    { title: 'Vacatures', text: 'Hier staan gevonden vacatures, je bewaarde vacatures en je sollicitaties. Ayla helpt je zoeken.', target: null },
    { title: 'Drie lijsten', text: 'Wissel tussen Gevonden, Bewaard en Sollicitaties.', target: 'vacancies-tabs' },
    { title: 'Zoeken met Ayla', text: 'Vertel Ayla welk werk je zoekt. De resultaten komen bij Gevonden.', target: 'vacancies-search', optional: true },
    { title: 'Open een vacature', text: 'Bekijk de functie, bewaar hem of begin met solliciteren.', target: 'vacancies-results' },
  ] },
  { id: 'plan', path: '/plan', steps: [
    { title: 'Je Plan', text: 'Een plan is een doel met stappen, zoals solliciteren of een opleiding starten.', target: null },
    { title: 'Nieuw plan', text: 'Geef je doel een naam. Voeg zelf stappen toe of vraag Ayla om voorstellen.', target: 'plan-new', optional: true },
    { title: 'Je plannen', text: 'Open een plan en vink stappen af. Afgeronde plannen staan onder Voltooid.', target: 'plan-list' },
    { title: 'Hulp van Ayla', text: 'Loop je vast? Vraag Ayla om je doel kleiner te maken of een stap voor te stellen.', target: 'ayla-composer' },
  ] },
  { id: 'messages', path: '/berichten', steps: [
    { title: 'Je berichten', text: 'Hier staan je e-mailgesprekken met werkgevers bij elkaar.', target: null },
    { title: 'E-mail koppelen', text: 'Koppel eerst je e-mailaccount om te kunnen lezen en sturen.', target: 'messages-connect', optional: true },
    { title: 'Nieuw bericht', text: 'Tik op de plus om een e-mail te schrijven.', target: 'messages-compose', optional: true },
    { title: 'Zoeken', text: 'Zoek in je gesprekken. Zet belangrijke gesprekken vast.', target: 'messages-search', optional: true },
    { title: 'Meer', text: 'Hier markeer je alles als gelezen, vind je verwijderde berichten en beheer je je account.', target: 'messages-more', optional: true },
  ] },
  { id: 'profile', path: '/profiel', steps: [
    { title: 'Je Profiel', text: 'Jij kiest wat je met wie deelt, bijvoorbeeld met een werkgever.', target: null },
    { title: 'Delen', text: 'Tik op delen om te kiezen wat je meestuurt en met wie.', target: 'profile-card' },
    { title: 'Selectie bewaren', text: 'Bewaar een selectie voor een ontvanger, zodat je niet steeds opnieuw kiest.', target: 'profile-selections', optional: true },
    { title: 'Wat je deelt', text: 'Zie wat nog toegankelijk is en wie je gegevens heeft bekeken.', target: 'profile-sharing' },
  ] },
  { id: 'settings', path: '/instellingen', steps: [
    { title: 'Instellingen', text: 'Hier maak je PAVE passend voor jou.', target: null },
    { title: 'Je account', text: 'Pas je naam of foto aan, of log uit.', target: 'settings-account' },
    { title: 'Voorkeuren', text: 'Kies kleur, weergave, taal en meldingen. Hier start je de uitleg opnieuw.', target: 'settings-general' },
    { title: 'Ayla en privacy', text: 'Bekijk wat Ayla onthoudt en hoe lang je chats bewaard blijven.', target: 'settings-privacy' },
  ] },
  { id: 'notifications', path: '/meldingen', steps: [
    { title: 'Je meldingen', text: 'Hier zie je wat er nieuw is over gesprekken, werk en bewijs.', target: null },
    { title: 'Filteren', text: 'Zoek, of kies Alles, Werk of Bewijs.', target: 'notifications-filters' },
    { title: 'Open een melding', text: 'Tik op een melding om te lezen wat er is gebeurd of om te reageren.', target: 'notifications-list' },
    { title: 'Meer', text: 'Markeer alles als gelezen of vind verwijderde meldingen terug.', target: 'notifications-more' },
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
