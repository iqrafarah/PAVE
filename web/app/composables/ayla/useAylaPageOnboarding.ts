import { PAGE_ONBOARDING_MESSAGES, pageOnboardingFor, readSeenPageOnboarding } from '~/utils/ayla/aylaPageOnboarding';
import type { PageOnboardingStep } from '~/utils/ayla/aylaPageOnboarding';

interface PageOnboardingState {
  isReady: boolean;
  seen: string[];
  pending: string | null;
  active: { id: string; path: string; step: number; steps: PageOnboardingStep[] } | null;
  problem: string | null;
}

const STORAGE_KEY = 'pave-page-onboarding';

export function useAylaPageOnboarding() {
  const state = useState<PageOnboardingState>('pave-page-onboarding', () => ({ isReady: false, seen: [], pending: null, active: null, problem: null }));

  function load() {
    if (!import.meta.client) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const seen = raw ? readSeenPageOnboarding(JSON.parse(raw)) : [];
      if (!seen) throw new Error('Unsupported page onboarding progress');
      state.value.seen = [...new Set([...state.value.seen, ...seen])];
      state.value.isReady = true;
      state.value.problem = null;
    } catch { state.value.problem = PAGE_ONBOARDING_MESSAGES.loadFailed; }
  }

  function request(path: string, event?: MouseEvent) {
    if (event && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    const page = pageOnboardingFor(path);
    if (!page || state.value.seen.includes(page.id)) return;
    state.value.pending = page.path;
  }

  function requestFromNavigation(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin === window.location.origin) request(url.pathname, event);
  }

  function start(path: string, visibleTargets: string[]) {
    if (!state.value.isReady || state.value.active || state.value.pending !== path) return false;
    const page = pageOnboardingFor(path);
    if (!page) return false;
    state.value.pending = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const seen = raw ? readSeenPageOnboarding(JSON.parse(raw)) : [];
      if (!seen) throw new Error('Unsupported page onboarding progress');
      state.value.seen = [...new Set([...state.value.seen, ...seen])];
      if (state.value.seen.includes(page.id)) return false;
      const nextSeen = [...state.value.seen, page.id];
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, seen: nextSeen }));
      state.value.seen = nextSeen;
      state.value.active = { id: page.id, path: page.path, step: 0, steps: page.steps.filter((step) => !step.optional || (step.target && visibleTargets.includes(step.target))) };
      state.value.problem = null;
      return true;
    } catch {
      state.value.problem = PAGE_ONBOARDING_MESSAGES.saveFailed;
      return false;
    }
  }

  function stop() { state.value.active = null; state.value.pending = null; }

  function leave(path: string) {
    if (state.value.active && state.value.active.path !== path) state.value.active = null;
    if (state.value.pending !== path) state.value.pending = null;
  }

  function next() {
    const active = state.value.active;
    if (!active) return;
    if (active.step === active.steps.length - 1) stop();
    else active.step += 1;
  }

  function previous() {
    if (state.value.active) state.value.active.step = Math.max(0, state.value.active.step - 1);
  }

  function reset() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, seen: [] }));
      stop();
      state.value.seen = [];
      state.value.isReady = true;
      state.value.problem = null;
      return true;
    } catch { state.value.problem = PAGE_ONBOARDING_MESSAGES.saveFailed; return false; }
  }

  return { state, load, request, requestFromNavigation, start, stop, leave, next, previous, reset };
}
