<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import { ONBOARDING_MESSAGES, ONBOARDING_STEPS } from '~/utils/ayla/aylaOnboarding';

const onboarding = useAylaOnboarding();
const conversation = useAylaConversation();
const user = useSupabaseUser();
const menu = useMainMenu();
const panel = useAylaPanel();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const card = useTemplateRef<HTMLDivElement>('card');
const maskId = useId();
const target = ref<DOMRect | null>(null);
const viewport = ref({ width: 0, height: 0 });
const cardHeight = ref(300);
const step = computed(() => onboarding.state.value.progress?.step ?? 0);
const isOpen = onboarding.isTourActive;
let previousFocus: HTMLElement | null = null;
let previousMenu = false;
let previousPanel = false;
let observer: ResizeObserver | null = null;

const cardPosition = computed(() => {
  const { width, height } = viewport.value;
  const unit = import.meta.client ? parseFloat(getComputedStyle(document.documentElement).fontSize) / 4 : 4;
  const margin = unit * 4;
  const gap = unit * 6;
  const maxWidth = unit * 154;
  const anchor = target.value;
  const availableRight = anchor ? width - anchor.right - gap - margin : 0;
  const fitsBeside = anchor && availableRight >= Math.min(maxWidth, unit * 80);
  const cardWidth = Math.min(maxWidth, fitsBeside ? availableRight : width - margin * 2);
  const left = fitsBeside ? anchor.right + gap : Math.max(margin, (width - cardWidth) / 2);
  const spaceAbove = anchor ? Math.max(0, anchor.top - gap - margin) : 0;
  const spaceBelow = anchor ? Math.max(0, height - anchor.bottom - gap - margin) : 0;
  const goesBelow = spaceBelow >= cardHeight.value || (spaceAbove < cardHeight.value && spaceBelow >= spaceAbove);
  const maxHeight = anchor && !fitsBeside ? (goesBelow ? spaceBelow : spaceAbove) : height - margin * 2;
  let desiredTop = (height - cardHeight.value) / 2;
  if (anchor) desiredTop = fitsBeside ? anchor.top - gap : goesBelow ? anchor.bottom + gap : anchor.top - gap - cardHeight.value;
  const top = Math.max(margin, Math.min(desiredTop, height - cardHeight.value - margin));
  return { left: `${left}px`, top: `${top}px`, width: `${cardWidth}px`, maxHeight: `${maxHeight}px` };
});

const arrowPosition = computed(() => {
  const anchor = target.value;
  const left = parseFloat(cardPosition.value.left);
  if (!anchor || anchor.right >= left) return null;
  const top = parseFloat(cardPosition.value.top);
  const center = Math.max(top + 24, Math.min(anchor.top + anchor.height / 2, top + cardHeight.value - 24));
  return { left: `${left}px`, top: `${center}px` };
});

function measure() {
  viewport.value = { width: window.innerWidth, height: window.innerHeight };
  cardHeight.value = card.value?.getBoundingClientRect().height ?? 300;
  const name = onboarding.isTourActive.value ? ONBOARDING_STEPS[step.value]!.target : null;
  const candidates = name ? document.querySelectorAll<HTMLElement>(`[data-onboarding="${name}"]`) : [];
  const element = Array.from(candidates).find((candidate) => candidate.getBoundingClientRect().width > 0);
  target.value = element?.getBoundingClientRect() ?? null;
}

async function showStep() {
  if (!isOpen.value) return;
  const highlightsMenu = ONBOARDING_STEPS[step.value]!.target !== null;
  menu.isMenuOpen.value = highlightsMenu && !window.matchMedia('(min-width: 48rem)').matches;
  panel.isCollapsed.value = true;
  await nextTick();
  measure();
  dialog.value?.querySelector<HTMLElement>('#onboarding-title')?.focus();
}

async function next() {
  if (step.value === ONBOARDING_STEPS.length - 1) return finish();
  onboarding.next();
}

async function finish(question = '') {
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
  <div v-if="onboarding.state.value.problem" role="status" class="fixed inset-x-4 top-4 z-60 mx-auto flex max-w-154 flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-4 text-sm text-heading shadow-modal">
    <p class="flex-1">{{ onboarding.state.value.problem }}</p>
    <button type="button" class="min-h-11 rounded-lg px-3 font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand" @click="onboarding.load()">{{ ONBOARDING_MESSAGES.retry }}</button>
    <button type="button" aria-label="Melding sluiten" class="min-h-11 rounded-lg px-3 text-brand focus-visible:outline-2 focus-visible:outline-brand" @click="onboarding.state.value.problem = null">Sluiten</button>
  </div>
  <dialog ref="dialog" aria-labelledby="onboarding-title" aria-describedby="onboarding-description" class="onboarding-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-heading backdrop:bg-transparent" @cancel="cancel">
    <svg aria-hidden="true" class="pointer-events-none absolute inset-0 size-full">
      <defs>
        <mask :id="maskId">
          <rect width="100%" height="100%" fill="white" />
          <rect v-if="target" :x="target.x - 6" :y="target.y - 6" :width="target.width + 12" :height="target.height + 12" rx="12" fill="black" />
        </mask>
      </defs>
      <rect width="100%" height="100%" class="fill-backdrop" :mask="`url(#${maskId})`" />
      <rect v-if="target" :x="target.x - 6" :y="target.y - 6" :width="target.width + 12" :height="target.height + 12" rx="12" fill="none" class="stroke-panel" stroke-width="3" />
    </svg>
    <svg v-if="arrowPosition" aria-hidden="true" viewBox="0 0 8 16" :style="arrowPosition" class="pointer-events-none absolute h-4 w-2 -translate-x-full -translate-y-1/2 fill-panel"><path d="M0 8 8 0v16Z" /></svg>
    <div ref="card" :style="cardPosition" class="absolute overflow-y-auto overscroll-contain rounded-xl shadow-onboarding">
      <AylaOnboardingCard v-if="onboarding.isTourActive.value" :step="step" @previous="onboarding.previous()" @next="next" @skip="onboarding.skip()" @choose="finish" />
      <p v-if="onboarding.state.value.problem" role="status" class="mt-3 rounded-xl bg-panel p-4 text-sm text-heading">{{ onboarding.state.value.problem }}</p>
    </div>
  </dialog>
</template>
