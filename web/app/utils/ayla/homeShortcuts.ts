import type { PaveAssetIconName } from '../icons/paveAssetIcons';
import { MAIN_PLACES } from '../layout/mainMenu';

/** The names in profiles.home_shortcuts, the same on iOS (PaveHomeShortcut). */
export type HomeShortcutId = 'vault' | 'vacancies' | 'plan' | 'messages' | 'profile';

export interface HomeShortcut {
  id: HomeShortcutId;
  label: string;
  path: string;
  icon: PaveAssetIconName;
  // Each icon has its own shape, so its own size keeps them looking equally big in the pills.
  iconClass: string;
}

const SHORTCUT_OF_PATH: Record<string, { id: HomeShortcutId; iconClass: string }> = {
  '/kluis': { id: 'vault', iconClass: 'h-4.5 w-5' },
  '/vacatures': { id: 'vacancies', iconClass: 'size-4.5' },
  '/plan': { id: 'plan', iconClass: 'size-4.75' },
  '/berichten': { id: 'messages', iconClass: 'size-4.5' },
  '/profiel': { id: 'profile', iconClass: 'h-4.25 w-3.5' },
};

/** What you can put under Ayla on the home screen: the places of the main menu, Ayla herself left out. */
export const HOME_SHORTCUTS: HomeShortcut[] = MAIN_PLACES.flatMap((place) => {
  const shortcut = SHORTCUT_OF_PATH[place.path];
  return place.icon === 'ayla' || !shortcut ? [] : [{ ...place, ...shortcut, icon: place.icon }];
});

/** Kluis, Plan and Profiel, as before you choose (Figma Start), also when the account has no choice (null). */
export const DEFAULT_HOME_SHORTCUTS: HomeShortcutId[] = ['vault', 'plan', 'profile'];

/** Only known shortcuts, each once, in the order of the menu. Not a list (nothing chosen yet): the default. */
export function normaliseHomeShortcuts(value: unknown): HomeShortcutId[] {
  if (!Array.isArray(value)) return [...DEFAULT_HOME_SHORTCUTS];
  return HOME_SHORTCUTS.map((shortcut) => shortcut.id).filter((id) => value.includes(id));
}
