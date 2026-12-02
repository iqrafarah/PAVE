// The looks the screens of Sollicitaties share, in the words of the rest of the web app (Plan, Kluis).
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export const APPLY_PRIMARY_BUTTON = `flex min-h-11 items-center justify-center gap-2 rounded-field bg-brand px-4 text-sm font-medium text-white hover:bg-ink disabled:opacity-60 ${FOCUS}`;
export const APPLY_SECONDARY_BUTTON = `flex min-h-11 items-center justify-center gap-2 rounded-field border-[1.5px] border-brand bg-white px-4 text-sm font-medium text-brand hover:bg-tint disabled:opacity-60 ${FOCUS}`;
export const APPLY_LINK_BUTTON = `min-h-10 rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint disabled:opacity-60 ${FOCUS}`;
export const APPLY_ROUND_BUTTON = `flex size-11 shrink-0 items-center justify-center rounded-full border border-card-line bg-white text-heading hover:bg-surface disabled:opacity-60 ${FOCUS}`;
export const APPLY_CARD = 'rounded-2xl border border-card-line bg-white';
export const APPLY_FIELD = 'w-full rounded-field border border-field-line bg-white px-3 text-sm font-medium text-heading outline-none placeholder:font-normal placeholder:text-ink-soft focus:border-brand aria-invalid:border-danger';
export const APPLY_SECTION_TITLE = 'px-1 text-sm font-semibold text-subtle';

/** A chip that is on or off: a filter, a status, a quick pick. */
export function applyChip(isOn: boolean) {
  return `min-h-9 rounded-full border px-3.5 text-sm font-medium ${FOCUS} ${isOn ? 'border-brand bg-brand text-white' : 'border-card-line bg-white text-heading hover:bg-surface'}`;
}
