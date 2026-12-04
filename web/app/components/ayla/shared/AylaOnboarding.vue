<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import { ONBOARDING_MESSAGES, ONBOARDING_STEPS } from '~/utils/ayla/aylaOnboarding';
import type { OnboardingStep } from '~/utils/ayla/aylaOnboarding';
import { onboardingCardPosition } from '~/utils/ayla/aylaOnboardingLayout';
import { PAGE_ONBOARDING_MESSAGES, pageOnboardingFor } from '~/utils/ayla/aylaPageOnboarding';
import { useAylaPageOnboarding } from '~/composables/ayla/useAylaPageOnboarding';

const onboarding = useAylaOnboarding();
const pages = useAylaPageOnboarding();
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
const cardHeight = ref(300);
const isPageTour = computed(() => pages.state.value.active !== null);
const steps = computed<readonly OnboardingStep[]>(() => pages.state.value.active?.steps ?? ONBOARDING_STEPS);
const step = computed(() => pages.state.value.active?.step ?? onboarding.state.value.progress?.step ?? 0);
const highlightsPage = computed(() => isPageTour.value || Boolean(steps.value[step.value]?.page));
const isOpen = computed(() => onboarding.isTourActive.value || isPageTour.value);
const problem = computed(() => pages.state.value.problem ?? onboarding.state.value.problem);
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
  cardHeight.value = card.value?.firstElementChild?.getBoundingClientRect().height ?? 300;
  const name = isOpen.value ? steps.value[step.value]?.target : null;
  const attribute = highlightsPage.value ? 'data-page-onboarding' : 'data-onboarding';
  const candidates = name ? document.querySelectorAll<HTMLElement>(`[${attribute}="${name}"]`) : [];
  const element = Array.from(candidates).find((candidate) => candidate.getBoundingClientRect().width > 0);
  target.value = element?.getBoundingClientRect() ?? null;
}

async function showStep() {
  if (!isOpen.value) return;
  const highlightsMenu = !highlightsPage.value && steps.value[step.value]!.target !== null;
  menu.isMenuOpen.value = highlightsMenu && !window.matchMedia('(min-width: 48rem)').matches;
  panel.isCollapsed.value = true;
  const path = steps.value[step.value]?.page;
  if (path && route.path !== path) await navigateTo(path);
  await nextTick();
  if (!isOpen.value) return;
  if (highlightsPage.value) {
    const name = steps.value[step.value]?.target;
    const element = name ? Array.from(document.querySelectorAll<HTMLElement>(`[data-page-onboarding="${name}"]`)).find((candidate) => candidate.getBoundingClientRect().width > 0) : null;
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    await nextTick();
  }
  observer?.disconnect();
  if (card.value) observer?.observe(card.value);
  if (card.value?.firstElementChild) observer?.observe(card.value.firstElementChild);
  measure();
  if (card.value) card.value.scrollTop = 0;
  dialog.value?.querySelector<HTMLElement>('#onboarding-title')?.focus({ preventScroll: true });
}

async function next() {
  if (isPageTour.value) { pages.next(); return; }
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
  skip();
}

function skip() { if (isPageTour.value) pages.stop(); else onboarding.skip(); }
function previous() { if (isPageTour.value) pages.previous(); else onboarding.previous(); }

function startPage() {
  if (!pages.state.value.pending || !onboarding.state.value.isReady || onboarding.canInvite.value || onboarding.isInvited.value || onboarding.isTourActive.value || onboarding.state.value.progress?.status === 'declined') return;
  const page = pageOnboardingFor(route.path);
  if (!page || !document.querySelector(`[data-page-tour="${page.id}"][data-page-tour-ready="true"]`)) return;
  if (document.querySelector('dialog[open]')) return;
  const visible = Array.from(document.querySelectorAll<HTMLElement>('[data-page-onboarding]')).filter((element) => element.getBoundingClientRect().width > 0).map((element) => element.dataset.pageOnboarding!);
  pages.start(route.path, visible);
}

function retry() {
  if (pages.state.value.problem) { pages.load(); pages.request(route.path); }
  else onboarding.load();
}
function dismissProblem() { pages.state.value.problem = null; onboarding.state.value.problem = null; }

onMounted(() => {
  pages.load();
  observer = new ResizeObserver(measure);
  if (card.value) observer.observe(card.value);
  window.addEventListener('resize', showStep);
  window.addEventListener('scroll', measure, true);
  document.addEventListener('transitionend', measure);
  pageObserver = new MutationObserver(() => { startPage(); if (isOpen.value && highlightsPage.value) measure(); });
  pageObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-page-tour-ready', 'open'] });
  watch(() => user.value?.sub, () => { pages.stop(); onboarding.reset(); void onboarding.load(); }, { immediate: true });
  watch(() => route.path, (path) => { pages.leave(path); startPage(); }, { flush: 'post' });
  watch([() => pages.state.value.pending, () => pages.state.value.isReady, () => onboarding.state.value.isReady, onboarding.canInvite, onboarding.isInvited], startPage, { flush: 'post' });
  watch(onboarding.isTourActive, (active) => { if (active) pages.stop(); });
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
  watch([step, isPageTour], showStep);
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
  pages.stop();
});
</script>

<template>
  <div v-if="problem" role="status" class="fixed inset-x-4 top-4 z-60 mx-auto flex max-w-154 flex-wrap items-center gap-3 rounded-xl border border-line bg-panel p-4 text-sm text-heading shadow-modal">
    <p class="flex-1">{{ problem }}</p>
    <button type="button" class="min-h-11 rounded-lg px-3 font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand" @click="retry">{{ ONBOARDING_MESSAGES.retry }}</button>
    <button type="button" aria-label="Melding sluiten" class="min-h-11 rounded-lg px-3 text-brand focus-visible:outline-2 focus-visible:outline-brand" @click="dismissProblem">Sluiten</button>
  </div>
  <dialog ref="dialog" aria-labelledby="onboarding-title" aria-describedby="onboarding-description" class="onboarding-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-heading backdrop:bg-transparent" @cancel="cancel" @keydown.esc.prevent.stop="skip">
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
      <AylaOnboardingCard v-if="isOpen" :step="step" :steps="steps" :questions="isPageTour ? [] : undefined" :finish-label="isPageTour ? PAGE_ONBOARDING_MESSAGES.finish : ONBOARDING_MESSAGES.finish" @previous="previous" @next="next" @skip="skip" @choose="finish" />
      <p v-if="problem" role="status" class="mt-3 rounded-xl bg-panel p-4 text-sm text-heading">{{ problem }}</p>
    </div>
  </dialog>
</template>
