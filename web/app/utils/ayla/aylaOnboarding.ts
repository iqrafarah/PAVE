export type OnboardingStatus = 'inProgress' | 'completed' | 'declined' | 'skipped';

export interface OnboardingProgress {
  version: 2;
  status: OnboardingStatus;
  step: number;
}

export const ONBOARDING_STEPS = [
  { title: 'Welkom bij PAVE', text: 'In PAVE verzamel je jouw ontwikkelgegevens, maak je plannen en ontdek je kansen voor studie en werk. We laten je kort zien waar je alles kunt vinden.', target: null },
  { title: 'Dit is AYLA', text: 'AYLA is je AI-assistent binnen PAVE. Ze helpt je met vragen, inspiratie en persoonlijke suggesties op basis van jouw doelen en gegevens.', target: 'ayla' },
  { title: 'Dit is je Kluis', text: 'Hier bewaar je certificaten, bewijsstukken en andere ontwikkelgegevens. Zo heb je alles op één plek en kun je snel terugvinden wat je nodig hebt.', target: 'vault' },
  { title: 'Dit zijn je vacatures', text: 'Hier vind je vacatures die bij je passen. Bewaar interessante vacatures en houd je sollicitaties bij. Zo zie je welke kansen je wilt volgen en hoe je sollicitaties ervoor staan.', target: 'vacancies' },
  { title: 'Dit is je Plan', text: 'In Plan werk je gericht toe naar een doel, zoals een opleiding of sollicitatie. Je kunt hier stappen aanmaken en je voortgang bijhouden.', target: 'plan' },
  { title: 'Dit is je Profiel', text: 'In je profiel beheer je welke informatie je over jezelf laat zien. Zo bepaal je zelf wat je deelt en hoe je jezelf presenteert.', target: 'profile' },
  { title: 'Dit zijn je instellingen', text: 'Via de instellingen kun je jouw PAVE-omgeving personaliseren. Denk aan voorkeuren, meldingen en hoe jouw dashboard eruitziet.', target: 'settings' },
  { title: 'Beginnen met AYLA', text: 'AYLA helpt je op weg met je volgende stap. Kies een voorbeeldvraag om klaar te zetten in de chat. Je kunt de vraag daar aanpassen en versturen, of zelf iets vragen.', target: null },
] as const;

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
  restartExplanation: 'AYLA laat je in acht stappen zien waar je alles kunt vinden in PAVE en helpt je met je eerste vraag.',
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
  if ((progress.version !== 1 && progress.version !== 2) || !['inProgress', 'completed', 'declined', 'skipped'].includes(String(progress.status))) return null;
  const stepCount = progress.version === 1 ? 7 : ONBOARDING_STEPS.length;
  if (typeof progress.step !== 'number' || !Number.isInteger(progress.step) || progress.step < 0 || progress.step >= stepCount) return null;
  // Version 1 had no vacancies step: resume at the same destination after the insertion.
  const step = progress.version === 1 && progress.step >= 3 ? progress.step + 1 : progress.step;
  return { version: 2, status: progress.status as OnboardingStatus, step };
}

export function advanceOnboarding(progress: OnboardingProgress): OnboardingProgress {
  if (progress.status !== 'inProgress') return progress;
  if (progress.step === ONBOARDING_STEPS.length - 1) return { ...progress, status: 'completed' };
  return { ...progress, step: progress.step + 1 };
}
