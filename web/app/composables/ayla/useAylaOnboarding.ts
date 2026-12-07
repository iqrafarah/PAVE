import { advanceOnboarding, ONBOARDING_MESSAGES, readOnboardingProgress } from '~/utils/ayla/aylaOnboarding';
import type { OnboardingProgress } from '~/utils/ayla/aylaOnboarding';

interface OnboardingState {
  userId: string | null;
  isReady: boolean;
  progress: OnboardingProgress | null;
  invitationVisible: boolean;
  problem: string | null;
}

const INVITATION_SEEN_KEY = 'pave-onboarding-invitation-seen';
const storageKey = (userId: string) => `pave-onboarding:${userId}`;
const emptyState = (): OnboardingState => ({ userId: null, isReady: false, progress: null, invitationVisible: false, problem: null });

export function useAylaOnboarding() {
  const user = useSupabaseUser();
  const state = useState<OnboardingState>('pave-onboarding', emptyState);
  const deviceSeen = useState('pave-onboarding-device-seen', () => false);
  const isCurrent = () => Boolean(state.value.userId && state.value.userId === user.value?.sub);
  const canInvite = computed(() => isCurrent() && state.value.isReady && !deviceSeen.value && !state.value.progress);
  const isInvited = computed(() => isCurrent() && state.value.invitationVisible);
  const isTourActive = computed(() => isCurrent() && state.value.isReady && state.value.progress?.status === 'inProgress');

  function reset() { state.value = emptyState(); }

  function load() {
    const userId = user.value?.sub;
    if (!import.meta.client || !userId) { reset(); return; }
    state.value = { ...emptyState(), userId };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null');
      const progress = readOnboardingProgress(saved?.progress ?? saved);
      if (saved && !progress) throw new Error('Unsupported onboarding progress');
      deviceSeen.value = deviceSeen.value || localStorage.getItem(INVITATION_SEEN_KEY) === 'true';
      if (progress) {
        localStorage.setItem(INVITATION_SEEN_KEY, 'true');
        deviceSeen.value = true;
      }
      state.value.progress = progress;
      state.value.isReady = true;
    } catch {
      state.value.problem = ONBOARDING_MESSAGES.loadFailed;
    }
  }

  function showInvitation() {
    if (!canInvite.value) return false;
    try {
      // Another tab may have displayed the question since this page loaded.
      if (localStorage.getItem(INVITATION_SEEN_KEY) === 'true') {
        deviceSeen.value = true;
        return false;
      }
      localStorage.setItem(INVITATION_SEEN_KEY, 'true');
      deviceSeen.value = true;
      state.value.invitationVisible = true;
      return true;
    } catch {
      deviceSeen.value = true;
      state.value.problem = ONBOARDING_MESSAGES.saveFailed;
      return false;
    }
  }

  function dismissInvitation() { state.value.invitationVisible = false; }

  function restart() {
    if (!state.value.isReady || !isCurrent()) return false;
    try {
      localStorage.setItem(INVITATION_SEEN_KEY, 'true');
      deviceSeen.value = true;
    } catch {
      state.value.problem = ONBOARDING_MESSAGES.saveFailed;
      return false;
    }
    return save({ version: 12, status: 'inProgress', step: 0 });
  }

  function save(progress: OnboardingProgress) {
    if (!state.value.isReady || !isCurrent()) return false;
    try {
      localStorage.setItem(storageKey(state.value.userId!), JSON.stringify(progress));
      state.value.progress = progress;
      state.value.invitationVisible = false;
      state.value.problem = null;
      return true;
    } catch {
      state.value.problem = ONBOARDING_MESSAGES.saveFailed;
      return false;
    }
  }

  const accept = () => isInvited.value && save({ version: 12, status: 'inProgress', step: 0 });
  const decline = () => isInvited.value && save({ version: 12, status: 'declined', step: 0 });
  const skip = () => isTourActive.value && save({ version: 12, status: 'skipped', step: state.value.progress!.step });
  const next = () => isTourActive.value && save(advanceOnboarding(state.value.progress!));
  const previous = () => isTourActive.value && save({ ...state.value.progress!, step: Math.max(0, state.value.progress!.step - 1) });

  return { state, canInvite, isInvited, isTourActive, load, reset, showInvitation, dismissInvitation, accept, decline, restart, skip, next, previous };
}
