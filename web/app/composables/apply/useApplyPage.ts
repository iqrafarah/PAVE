import type { ComputedRef, InjectionKey } from 'vue';
import type { ApplyBlock, ApplyDraft } from '~/types/apply';

/** What the parts of a page need to draw themselves (iOS ApplicationPageInteraction and the page's environment). */
export interface ApplyPageContext {
  draft: ComputedRef<ApplyDraft>;
  /** The profile photo, when the draft shows one and the account has one. */
  photo: ComputedRef<string | null>;
  /** The page is in the editor: empty parts show what goes there, and a block can be chosen. */
  isEditing: ComputedRef<boolean>;
  /** The entries that carry the tick of verified evidence. */
  verified: ComputedRef<Set<string>>;
  selection: ComputedRef<ApplyBlock | null>;
  isWriting: (block: ApplyBlock) => boolean;
  select: (block: ApplyBlock) => void;
}

export const APPLY_PAGE_KEY: InjectionKey<ApplyPageContext> = Symbol('apply-page');

export function useApplyPage() {
  const context = inject(APPLY_PAGE_KEY);
  if (!context) throw new Error('A part of a CV page was drawn outside ApplyPages.');
  const cv = computed(() => context.draft.value.cv);
  /** The name, or what goes there while editing; a space on paper so the line keeps its height. */
  const name = computed(() => cv.value.name || (context.isEditing.value ? APPLY_NAME : ' '));
  return { ...context, cv, name };
}
