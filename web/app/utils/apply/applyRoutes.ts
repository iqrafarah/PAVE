import type { ApplyDocument } from '~/types/apply';

// Where the screens of Sollicitaties live.
export const APPLY_LIST_ROUTE = '/vacatures?tab=sollicitaties';
export const APPLY_NEW_ROUTE = '/sollicitatie/nieuw';
/** "Nieuwe sollicitatie": the form for a vacancy you found yourself, whatever another screen handed over. */
export const APPLY_NEW_OWN_ROUTE = '/sollicitatie/nieuw?zelf=1';
/** Where another screen leaves the vacancy to apply for, as JSON in session storage, before it opens `APPLY_NEW_ROUTE`. */
export const APPLY_VACANCY_STORAGE_KEY = 'pave:apply:vacancy';
export const APPLY_EDIT_QUERY = 'bewerk';
const EDIT_VALUES: Record<ApplyDocument, string> = { cv: 'cv', letter: 'brief' };

/** Mijn sollicitatie of one vacancy, or its editor on the CV or the letter. */
export function applyRoute(vacancyId: string, edit?: ApplyDocument) {
  const path = `/sollicitatie/${encodeURIComponent(vacancyId)}`;
  return edit ? `${path}?${APPLY_EDIT_QUERY}=${EDIT_VALUES[edit]}` : path;
}

export function applyEditDocument(value: unknown): ApplyDocument | null {
  if (value === EDIT_VALUES.cv) return 'cv';
  return value === EDIT_VALUES.letter ? 'letter' : null;
}
