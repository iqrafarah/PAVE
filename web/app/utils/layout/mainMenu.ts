import type { PaveAssetIconName } from '../icons/paveAssetIcons';
import { MEMORY_PAGE_PATH } from '../ayla/aylaScreens';

export interface MainPlace {
  label: string;
  path: string;
  // The pixel A for Ayla; an iOS asset for the rest (iOS MainDestination.icon).
  icon: PaveAssetIconName | 'ayla';
}

/** The places at the top of the menu, in the iPhone's order (iOS MainDestination.main). */
export const MAIN_PLACES: MainPlace[] = [
  { label: 'Ayla', path: '/', icon: 'ayla' },
  { label: 'Kluis', path: '/kluis', icon: 'IconFolder' },
  { label: 'Vacatures', path: '/vacatures', icon: 'IconBriefcaseSolid' },
  { label: 'Plan', path: '/plan', icon: 'IconMap' },
  { label: 'Berichten', path: '/berichten', icon: 'IconEnvelopeSolid' },
  { label: 'Profiel', path: '/profiel', icon: 'IconPerson' },
];

/** Ayla is open on the home screen and in a chat, but not on "Wat Ayla over je weet" (part of the settings). */
export function isPlaceActive(place: MainPlace, path: string) {
  if (place.path === '/') return path === '/' || (path.startsWith('/ayla') && path !== MEMORY_PAGE_PATH);
  return path.startsWith(place.path);
}

