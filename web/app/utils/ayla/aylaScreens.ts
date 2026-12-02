import type { AylaScreen } from '~/types/ayla';
import { SETTINGS_PATH } from '../settings/settingsMessages';

export const MEMORY_PAGE_PATH = '/ayla/geheugen';

interface ScreenRoute {
  path: string;
  name: string;
}

export const AYLA_NOTIFICATIONS_PATH = '/meldingen';
export const AYLA_MESSAGES_PATH = '/berichten';
export const AYLA_VACANCIES_PATH = '/vacatures';
export const AYLA_PROFILE_PATH = '/profiel';
export const AYLA_APPLICATION_PATH = (id: string) => `/sollicitatie/${encodeURIComponent(id)}`;

// Where a screen from Ayla's `navigation` lives on the web. Screens missing here are ignored, and a screen only opens
// once its page exists (checked against the router before showing the button).
const SCREEN_ROUTES: Partial<Record<AylaScreen, ScreenRoute>> = {
  home: { path: '/', name: 'het startscherm' },
  settings: { path: SETTINGS_PATH, name: 'Instellingen' },
  vault: { path: '/kluis', name: 'je kluis' },
  plans: { path: '/plan', name: 'je plan' },
  vacancies: { path: AYLA_VACANCIES_PATH, name: 'Vacatures' },
  profile: { path: AYLA_PROFILE_PATH, name: 'je profiel' },
};

/** The pages of Instellingen Ayla can open, by the name her action gives them (iOS SettingsDestination). */
export const AYLA_SETTINGS_PAGES: Record<string, string> = {
  appearance: '/instellingen/weergave',
  devices: '/instellingen/apparaten',
  ayla: '/instellingen/ayla',
  privacy: '/instellingen/privacy',
  retention: '/instellingen/gegevens-bewaren',
  archive: '/instellingen/gearchiveerd',
};

export function getScreenRoute(screen: AylaScreen) {
  return SCREEN_ROUTES[screen] ?? null;
}

/** Whether the web app has a page at this path (the vault, plan and profile pages do not exist yet). */
export function hasPageAt(routes: { path: string }[], path: string) {
  return routes.some((route) => route.path === path);
}

const OPEN_VERBS = /\b(open|opent|ga naar|ga eens naar|breng me naar|neem me mee naar|toon|laat zien)\b/i;
const ASKED_SCREENS: [RegExp, AylaScreen][] = [
  [/\bkluis\b/i, 'vault'],
  [/\b(plan|plannen)\b/i, 'plans'],
  [/\bprofiel\b/i, 'profile'],
  [/\bvacatures\b/i, 'vacancies'],
  [/\binstellingen\b/i, 'settings'],
];
const ASKED_PATHS: [RegExp, string][] = [
  [/\bmeldingen\b/i, AYLA_NOTIFICATIONS_PATH],
  [/\bberichten\b/i, AYLA_MESSAGES_PATH],
];

/** A short "open mijn kluis" names one page and nothing else: "open de map Stages in mijn kluis" is more than that. */
function asksOnlyToOpen(asked: string) {
  return asked.length <= 60 && OPEN_VERBS.test(asked) && !/\b(map|bewijs|chat|gesprek|project|en)\b/i.test(asked);
}

/** The screen a short "open mijn kluis" / "ga naar mijn plan" asks for, or null when the question is about something else. */
export function screenAskedFor(text: string): AylaScreen | null {
  const asked = text.trim();
  if (!asksOnlyToOpen(asked)) return null;
  return ASKED_SCREENS.find(([pattern]) => pattern.test(asked))?.[1] ?? null;
}

/** Meldingen and Berichten are no screens in Ayla's contract (on iOS they are actions): "open mijn meldingen" opens it all the same. */
export function pathAskedFor(text: string): string | null {
  const asked = text.trim();
  if (!asksOnlyToOpen(asked)) return null;
  return ASKED_PATHS.find(([pattern]) => pattern.test(asked))?.[1] ?? null;
}
