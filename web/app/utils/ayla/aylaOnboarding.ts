export type OnboardingStatus = 'inProgress' | 'completed' | 'declined' | 'skipped';

export interface OnboardingProgress {
  version: 12;
  status: OnboardingStatus;
  step: number;
}

export interface OnboardingStep {
  title: string;
  text: string;
  /** The place that lights up (`data-onboarding`) where it is on screen; otherwise the card sits in the middle. */
  target: string | null;
  /** The page the step opens behind the card; null stays where you are. */
  page: string | null;
  /** The place is in the menu: on a phone the menu opens for it, over the page, since that is how you get there. */
  menu?: boolean;
  /** The text on a wide screen, where the place looks different than in the phone menu. */
  wideText?: string;
}

/**
 * The introduction, as on iOS, without search (on the web it sits in the chats panel, not in the menu) and with
 * Meldingen just before Instellingen, where the bell is in the rail. It starts and ends on the start page (Ayla), also when restarted from the
 * settings. First the button that opens and closes the menu, then the menu from top to
 * bottom. It ends with example questions to start with.
 */
export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { title: 'Welkom bij PAVE', text: 'Je eigen plek voor wat je kunt, voor werk en voor je volgende stap. Jij bepaalt wie wat ziet.', target: null, page: '/' },
  { title: 'Het menu', text: 'Met deze knop open en sluit je het menu. Daarin vind je alle onderdelen van PAVE, die we nu langslopen.', target: 'menu-button', page: '/' },
  { title: 'Ayla', text: 'Ayla is je assistent. Stel je vraag in je eigen woorden; met de paperclip voeg je een bestand toe.', target: 'ayla', page: '/', menu: true },
  { title: 'Kluis', text: 'Bewaar diploma’s, certificaten en werkervaring. Met de plus voeg je iets toe; Ayla vult het in, jij controleert het.', target: 'vault', page: '/kluis', menu: true },
  { title: 'Vacatures', text: 'Ayla zoekt vacatures die bij je passen. Bewaar wat je aanspreekt en volg je sollicitaties op één plek.', target: 'vacancies', page: '/vacatures', menu: true },
  { title: 'Plan', text: 'Maak van een doel kleine, haalbare stappen en vink af wat klaar is. Ayla kan stappen voorstellen.', target: 'plan', page: '/plan', menu: true },
  { title: 'Berichten', text: 'Koppel je iCloud-mail en mail met werkgevers vanuit PAVE. Antwoorden komen hier binnen.', target: 'messages', page: '/berichten', menu: true },
  { title: 'Profiel', text: 'Jij bepaalt wat je deelt en met wie. Je ziet wie je gegevens bekeek en stopt met delen wanneer je wilt.', target: 'profile', page: '/profiel', menu: true },
  { title: 'Meldingen', text: 'Bij de bel zie je nieuws over je bewijs, sollicitaties en berichten. Het cijfer toont wat je nog niet las.', target: 'notifications', page: '/meldingen', menu: true },
  { title: 'Instellingen', text: 'Je vindt ze via je profiel onderin het menu. Pas er je kleur, taal en meldingen aan, of start deze uitleg opnieuw.', target: 'settings', page: '/instellingen', menu: true,
    // On a wide screen Instellingen is the gear in the rail; on a phone it is only in the profile menu.
    wideText: 'Met het tandwiel onderin het menu pas je je kleur, taal en meldingen aan, of start je deze uitleg opnieuw.' },
  { title: 'Beginnen met Ayla', text: 'Kies een voorbeeldvraag om te beginnen, of stel zelf een vraag.', target: null, page: '/' },
];

/** The example questions on the last step; choosing one starts a new chat with it ready to send. */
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
  restartExplanation: 'Ayla laat je in een paar korte stappen zien waar je alles vindt in PAVE.',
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
  const version = progress.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version > 12) return null;
  if (!['inProgress', 'completed', 'declined', 'skipped'].includes(String(progress.status))) return null;
  if (typeof progress.step !== 'number' || !Number.isInteger(progress.step) || progress.step < 0) return null;
  const status = progress.status as OnboardingStatus;
  // Versions 1–11 were earlier tours with other steps, so an unfinished one starts again at Welcome.
  if (version < 12) return { version: 12, status, step: 0 };
  if (progress.step >= ONBOARDING_STEPS.length) return null;
  return { version: 12, status, step: progress.step };
}

export function advanceOnboarding(progress: OnboardingProgress): OnboardingProgress {
  if (progress.status !== 'inProgress') return progress;
  if (progress.step === ONBOARDING_STEPS.length - 1) return { ...progress, status: 'completed' };
  return { ...progress, step: progress.step + 1 };
}
