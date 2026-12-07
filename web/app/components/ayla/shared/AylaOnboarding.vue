<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import { ONBOARDING_MESSAGES, ONBOARDING_STEPS } from '~/utils/ayla/aylaOnboarding';
import { onboardingCardPosition } from '~/utils/ayla/aylaOnboardingLayout';

const onboarding = useAylaOnboarding();
const route = useRoute();
const conversation = useAylaConversation();
const user = useSupabaseUser();
const menu = useMainMenu();
const panel = useAylaPanel();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const card = useTemplateRef<HTMLDivElement>('card');
const maskId = useId();
const target = ref<DOMRect | null>(null);
const viewport = ref({ width: 0, height: 0 });
const cardHeight = ref(240);
const isWide = ref(false);
const step = computed(() => onboarding.state.value.progress?.step ?? 0);
const isOpen = computed(() => onboarding.isTourActive.value);
const problem = computed(() => onboarding.state.value.problem);
let previousFocus: HTMLElement | null = null;
let previousMenu = false;
let previousPanel = false;
let observer: ResizeObserver | null = null;
let pageObserver: MutationObserver | null = null;

const cardPosition = computed(() => {
  const { width, height } = viewport.value;
  const unit = import.meta.client ? parseFloat(getComputedStyle(document.documentElement).fontSize) / 4 : 4;
  return onboardingCardPosition({ width, height, cardHeight: cardHeight.value, unit, anchor: target.value });
});

// A small arrow from the card to the place in the menu, when the card is beside it.
const arrowPosition = computed(() => {
  const anchor = target.value;
  const left = parseFloat(cardPosition.value.left);
  if (!anchor || anchor.right >= left) return null;
  const top = parseFloat(cardPosition.value.top);
  const center = Math.max(top + 24, Math.min(anchor.top + anchor.height / 2, top + cardHeight.value - 24));
  return { left: `${left}px`, top: `${center}px` };
});

/** The place for this step that is on screen: in the rail on a wide screen, in the opened menu on a phone. */
function targetElement() {
  const name = isOpen.value ? ONBOARDING_STEPS[step.value]?.target : null;
  if (!name) return null;
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-onboarding~="${name}"]`)).find((element) => element.getBoundingClientRect().width > 0) ?? null;
}

function measure() {
  viewport.value = { width: window.innerWidth, height: window.innerHeight };
  isWide.value = window.matchMedia('(min-width: 48rem)').matches;
  cardHeight.value = card.value?.firstElementChild?.getBoundingClientRect().height ?? 240;
  target.value = targetElement()?.getBoundingClientRect() ?? null;
}

async function showStep() {
  if (!isOpen.value) return;
  const current = ONBOARDING_STEPS[step.value]!;
  // The chats panel stays closed, so the page of each step has the room.
  panel.isCollapsed.value = true;
  const path = current.page;
  if (path && route.path !== path) await navigateTo(path);
  await nextTick();
  if (!isOpen.value) return;
  // On a phone the menu opens for the places in it, over their page: the menu is how you get there.
  menu.isMenuOpen.value = Boolean(current.menu) && !window.matchMedia('(min-width: 48rem)').matches;
  await nextTick();
  targetElement()?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  await nextTick();
  observer?.disconnect();
  if (card.value) observer?.observe(card.value);
  if (card.value?.firstElementChild) observer?.observe(card.value.firstElementChild);
  measure();
  if (card.value) card.value.scrollTop = 0;
  dialog.value?.querySelector<HTMLElement>('#onboarding-title')?.focus({ preventScroll: true });
}

/** The last step: finish the tour and start a new chat with Ayla, with the chosen example question ready to send. */
async function finish(question: string) {
  if (step.value !== ONBOARDING_STEPS.length - 1 || !onboarding.next()) return;
  conversation.questionForNewChat.value = question;
  await navigateTo('/');
}

function cancel(event: Event) {
  event.preventDefault();
  onboarding.skip();
}

onMounted(() => {
  observer = new ResizeObserver(measure);
  if (card.value) observer.observe(card.value);
  window.addEventListener('resize', showStep);
  window.addEventListener('scroll', measure, true);
  document.addEventListener('transitionend', measure);
  // The page of a step loads its content after navigating; find the target again once it is there.
  pageObserver = new MutationObserver(() => { if (isOpen.value) measure(); });
  pageObserver.observe(document.body, { childList: true, subtree: true });
  watch(() => user.value?.sub, () => { onboarding.reset(); void onboarding.load(); }, { immediate: true });
  watch(isOpen, async (open) => {
    if (open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousMenu = menu.isMenuOpen.value;
      previousPanel = panel.isCollapsed.value;
      dialog.value?.showModal();
      await showStep();
    } else if (dialog.value?.open) {
      dialog.value?.close();
      menu.isMenuOpen.value = previousMenu;
      panel.isCollapsed.value = previousPanel;
      previousFocus?.focus();
    }
  }, { immediate: true });
  watch(step, showStep);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  pageObserver?.disconnect();
  window.removeEventListener('resize', showStep);
  window.removeEventListener('scroll', measure, true);
  document.removeEventListener('transitionend', measure);
  if (isOpen.value) {
    menu.isMenuOpen.value = previousMenu;
    panel.isCollapsed.value = previousPanel;
  }
});
</script>

<template>
  <div v-if="problem" role="status" class="fixed inset-x-4 top-4 z-60 mx-auto flex max-w-110 flex-wrap items-center gap-3 rounded-2xl bg-panel p-4 text-sm text-heading shadow-modal">
    <p class="flex-1">{{ problem }}</p>
    <button type="button" class="min-h-10 rounded-field px-3 font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="onboarding.load()">{{ ONBOARDING_MESSAGES.retry }}</button>
    <button type="button" aria-label="Melding sluiten" class="min-h-10 rounded-field px-3 text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="onboarding.state.value.problem = null">Sluiten</button>
  </div>
  <dialog ref="dialog" aria-labelledby="onboarding-title" aria-describedby="onboarding-description" class="onboarding-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-heading backdrop:bg-transparent" @cancel="cancel">
    <svg aria-hidden="true" class="pointer-events-none absolute inset-0 size-full">
      <defs>
        <mask :id="maskId">
          <rect width="100%" height="100%" fill="white" />
          <rect v-if="target" :x="target.x - 6" :y="target.y - 6" :width="target.width + 12" :height="target.height + 12" rx="14" fill="black" />
        </mask>
      </defs>
      <rect width="100%" height="100%" class="fill-backdrop" :mask="`url(#${maskId})`" />
      <rect v-if="target" :x="target.x - 6" :y="target.y - 6" :width="target.width + 12" :height="target.height + 12" rx="14" fill="none" class="stroke-panel" stroke-width="3" />
    </svg>
    <svg v-if="arrowPosition" aria-hidden="true" viewBox="0 0 8 16" :style="arrowPosition" class="pointer-events-none absolute h-4 w-2 -translate-x-full -translate-y-1/2 fill-panel"><path d="M0 8 8 0v16Z" /></svg>
    <div ref="card" :style="cardPosition" class="absolute overflow-y-auto overscroll-contain rounded-2xl">
      <AylaOnboardingCard v-if="isOpen" :step="step" :wide="isWide" @previous="onboarding.previous()" @next="onboarding.next()" @skip="onboarding.skip()" @finish="finish" />
    </div>
  </dialog>
</template>
