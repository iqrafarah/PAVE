const STEP_MS = 45;
const MAX_STEPS = 8;

/**
 * For a <TransitionGroup>: rows that come in together (search results, the steps of a new plan) come in one after
 * another, the way iOS reveals them; a single row that is added comes in at once. Bind `@before-enter="onBeforeEnter"`
 * and `@after-enter="onAfterEnter"`.
 */
export function useStagger(stepMs = STEP_MS) {
  let entering = 0;
  let isCounting = false;

  function onBeforeEnter(element: Element) {
    const order = Math.min(entering++, MAX_STEPS);
    (element as HTMLElement).style.transitionDelay = `${order * stepMs}ms`;
    if (isCounting) return;
    isCounting = true;
    requestAnimationFrame(() => {
      entering = 0;
      isCounting = false;
    });
  }

  function onAfterEnter(element: Element) {
    (element as HTMLElement).style.transitionDelay = '';
  }

  return { onBeforeEnter, onAfterEnter };
}
