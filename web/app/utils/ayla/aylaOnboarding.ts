export type OnboardingStatus = 'inProgress' | 'completed' | 'declined' | 'skipped';

export interface OnboardingProgress {
  version: 6;
  status: OnboardingStatus;
  step: number;
}

export interface OnboardingStep {
  title: string;
  text: string;
  target: string | null;
  page?: string;
}

export const AYLA_CHAT_ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { title: 'Je gesprek met AYLA', text: 'Vertel waar je hulp bij wilt, bijvoorbeeld een opleiding kiezen, werk zoeken of een plan maken. Je hoeft je vraag niet perfect te formuleren.', target: null },
  { title: 'Stel je vraag', text: 'Typ hier je vraag en verstuur hem met de verzendknop. Je kunt doorvragen op het antwoord van AYLA. Met de paperclip voeg je een bestand toe. Via de knoppen bij de chat kun je ook bewijs uit je Kluis of een plan toevoegen.', target: 'ayla-composer' },
  { title: 'De snelkoppelingen', text: 'Met deze snelkoppelingen open je direct je Kluis, Plan of Profiel. In je Kluis bewaar je bewijs, in Plan werk je aan je doelen en via Profiel kies je wat je deelt.', target: 'ayla-shortcuts' },
  { title: 'Je eerdere gesprekken', text: 'Via de knoppen bovenaan open je het menu of de chatgeschiedenis. Zo vind je eerdere gesprekken terug en kun je een nieuw gesprek beginnen.', target: 'ayla-history' },
];

export const ONBOARDING_OVERVIEW_STEPS = [
  { title: 'Welkom bij PAVE', text: 'In PAVE verzamel je jouw ontwikkelgegevens, maak je plannen en ontdek je kansen voor studie en werk. We laten je kort zien waar je alles kunt vinden.', target: null },
  { title: 'Dit is AYLA', text: 'AYLA is je AI-assistent binnen PAVE. Ze helpt je met vragen, inspiratie en persoonlijke suggesties op basis van jouw doelen en gegevens.', target: 'ayla' },
  { title: 'Dit is je Kluis', text: 'Hier bewaar je certificaten, bewijsstukken en andere ontwikkelgegevens. Zo heb je alles op één plek en kun je snel terugvinden wat je nodig hebt.', target: 'vault' },
  { title: 'Dit zijn je vacatures', text: 'Hier vind je vacatures die bij je passen. Bewaar interessante vacatures en houd je sollicitaties bij. Zo zie je welke kansen je wilt volgen en hoe je sollicitaties ervoor staan.', target: 'vacancies' },
  { title: 'Dit is je Plan', text: 'In Plan werk je gericht toe naar een doel, zoals een opleiding of sollicitatie. Je kunt hier stappen aanmaken en je voortgang bijhouden.', target: 'plan' },
  { title: 'Dit zijn je berichten', text: 'Hier kun je e-mails sturen naar en ontvangen van werkgevers en sollicitanten. Zo houd je contact en vind je gesprekken over sollicitaties op één plek terug.', target: 'messages' },
  { title: 'Dit is je Profiel', text: 'In je profiel beheer je welke informatie je over jezelf laat zien. Zo bepaal je zelf wat je deelt en hoe je jezelf presenteert.', target: 'profile' },
  { title: 'Dit zijn je instellingen', text: 'Via de instellingen kun je jouw PAVE-omgeving personaliseren. Denk aan voorkeuren, meldingen en hoe jouw dashboard eruitziet.', target: 'settings' },
  { title: 'Beginnen met AYLA', text: 'AYLA helpt je op weg met je volgende stap. Kies een voorbeeldvraag om klaar te zetten in de chat. Je kunt de vraag daar aanpassen en versturen, of zelf iets vragen.', target: null },
] as const;

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  ...ONBOARDING_OVERVIEW_STEPS.slice(0, 2),
  ...AYLA_CHAT_ONBOARDING_STEPS.map((step) => ({ ...step, page: '/' })),
  ...ONBOARDING_OVERVIEW_STEPS.slice(2, -1),
  { title: 'Dit zijn je meldingen', text: 'Hier vind je updates over je gesprekken, werk en bewijs. Open een melding om te lezen wat er is gebeurd of welke actie je kunt uitvoeren. Het cijfer bij de bel laat zien hoeveel meldingen je nog niet hebt gelezen.', target: 'notifications' },
  ...ONBOARDING_OVERVIEW_STEPS.slice(-1),
];

export const ONBOARDING_STARTER_QUESTIONS = [
  'Help me ontdekken welke opleiding of welk werk bij me past.',
  'Hoe maak ik een plan voor mijn volgende stap?',
  'Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?',
] as const;

export const ONBOARDING_MESSAGES = {
  invitation: 'Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden.',
  yes: 'Ja, graag',
  no: 'Nee, bedankt',
  restart: 'Uitleg opnieuw bekijken',
  restartQuestion: 'Wil je de uitleg opnieuw bekijken?',
  restartExplanation: 'AYLA laat je in veertien stappen zien waar je alles kunt vinden in PAVE, hoe de chat werkt en hoe je je eerste vraag stelt.',
  restartConfirm: 'Start uitleg',
  previous: 'Vorige',
  next: 'Volgende',
  skip: 'Overslaan',
  finish: 'Naar AYLA',
  retry: 'Opnieuw proberen',
  loadFailed: 'Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw.',
  saveFailed: 'Je keuze kon niet worden bewaard. Probeer het opnieuw.',
} as const;

export function readOnboardingProgress(value: unknown): OnboardingProgress | null {
  if (!value || typeof value !== 'object') return null;
  const progress = value as Record<string, unknown>;
  if ((progress.version !== 1 && progress.version !== 2 && progress.version !== 3 && progress.version !== 4 && progress.version !== 5 && progress.version !== 6) || !['inProgress', 'completed', 'declined', 'skipped'].includes(String(progress.status))) return null;
  const stepCounts = { 1: 7, 2: 8, 3: ONBOARDING_OVERVIEW_STEPS.length, 4: 12, 5: 13, 6: ONBOARDING_STEPS.length };
  const stepCount = stepCounts[progress.version];
  if (typeof progress.step !== 'number' || !Number.isInteger(progress.step) || progress.step < 0 || progress.step >= stepCount) return null;
  // Keep the saved destination when inserting Vacancies (v2), Messages (v3), chat explanations (v4), shortcuts (v5) and notifications (v6).
  let step = progress.step;
  if (progress.version === 1 && step >= 3) step += 1;
  if (progress.version < 3 && step >= 5) step += 1;
  if (progress.version < 4 && step >= 2) step += 3;
  if (progress.version < 5 && step >= 4) step += 1;
  if (progress.version < 6 && step >= 12) step += 1;
  return { version: 6, status: progress.status as OnboardingStatus, step };
}

export function advanceOnboarding(progress: OnboardingProgress): OnboardingProgress {
  if (progress.status !== 'inProgress') return progress;
  if (progress.step === ONBOARDING_STEPS.length - 1) return { ...progress, status: 'completed' };
  return { ...progress, step: progress.step + 1 };
}
