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
  { title: 'Je gesprek met Ayla', text: 'Vertel waar je hulp bij wilt, bijvoorbeeld werk zoeken of een plan maken. Je hoeft het niet perfect te zeggen.', target: null },
  { title: 'Stel je vraag', text: 'Typ hier je vraag. Met de paperclip voeg je een bestand toe.', target: 'ayla-composer' },
  { title: 'De snelkoppelingen', text: 'Hiermee open je snel je Kluis, Plan of Profiel.', target: 'ayla-shortcuts' },
  { title: 'Menu en gesprekken', text: 'Hier open je het menu en je eerdere gesprekken.', target: 'ayla-history' },
];

export const ONBOARDING_OVERVIEW_STEPS = [
  { title: 'Welkom bij PAVE', text: 'Hier bewaar je wat je hebt geleerd, maak je plannen en vind je werk. We laten je kort zien waar alles staat.', target: null },
  { title: 'Dit is Ayla', text: 'Ayla is je assistent in PAVE. Ze denkt met je mee over vragen, werk en plannen.', target: 'ayla' },
  { title: 'Dit is je Kluis', text: 'In je Kluis bewaar je je bewijs, zoals diploma’s en certificaten.', target: 'vault' },
  { title: 'Dit zijn je vacatures', text: 'Hier vind je vacatures die bij je passen en volg je je sollicitaties.', target: 'vacancies' },
  { title: 'Dit is je Plan', text: 'Hier maak je een plan voor je volgende stap en vink je af wat klaar is.', target: 'plan' },
  { title: 'Dit zijn je berichten', text: 'Hier lees en stuur je e-mails over je sollicitaties.', target: 'messages' },
  { title: 'Dit is je Profiel', text: 'Hier kies je wat je met wie deelt.', target: 'profile' },
  { title: 'Dit zijn je instellingen', text: 'Hier pas je je gegevens, kleur en meldingen aan.', target: 'settings' },
  { title: 'Beginnen met Ayla', text: 'Kies een voorbeeldvraag om te beginnen, of stel zelf een vraag.', target: null },
] as const;

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  ...ONBOARDING_OVERVIEW_STEPS.slice(0, 2),
  ...AYLA_CHAT_ONBOARDING_STEPS.map((step) => ({ ...step, page: '/' })),
  ...ONBOARDING_OVERVIEW_STEPS.slice(2, -1),
  { title: 'Dit zijn je meldingen', text: 'Hier zie je wat er nieuw is. Het cijfer bij de bel laat zien hoeveel je nog niet hebt gelezen.', target: 'notifications' },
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
  restartExplanation: 'Ayla laat je in veertien korte stappen zien waar je alles vindt in PAVE.',
  restartConfirm: 'Start uitleg',
  previous: 'Vorige',
  next: 'Volgende',
  skip: 'Overslaan',
  finish: 'Naar Ayla',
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
