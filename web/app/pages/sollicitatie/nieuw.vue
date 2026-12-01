<script setup lang="ts">
import type { ApplyTemplate, ApplyVacancy } from '~/types/apply';

// A new application (iOS ApplicationStudioView, the gallery and the content step): for the vacancy another screen
// handed over, or one you fill in yourself. First a design, then what goes in; nothing is kept until you begin.
type Mode = 'loading' | 'own' | 'studio' | 'failed';

const route = useRoute();
const studio = useApplicationStudio();
const applications = useApplications();
const mode = ref<Mode>('loading');
const isBeginning = ref(false);
const confirm = useTemplateRef<{ open: () => void }>('confirm');

const state = computed(() => studio.state.value);
const vacancy = computed(() => studio.draft.value?.vacancy ?? null);
const title = computed(() => (mode.value === 'studio' && vacancy.value ? applyTitle(vacancy.value) : APPLY_NEW));
const isChoosingContent = computed(() => mode.value === 'studio' && state.value.stage === 'start');

useHead({ title: () => `${title.value} - PAVE` });

function handedOver(): ApplyVacancy | null {
  try {
    return readApplyVacancy(JSON.parse(sessionStorage.getItem(APPLY_VACANCY_STORAGE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

function forget() {
  try {
    sessionStorage.removeItem(APPLY_VACANCY_STORAGE_KEY);
  } catch {
    // Without session storage there is nothing to forget.
  }
}

async function startFor(next: ApplyVacancy) {
  mode.value = 'loading';
  await applications.load();
  // One application per vacancy: the one that is there opens.
  if (applications.find(next.id)) {
    forget();
    await navigateTo(applyRoute(next.id), { replace: true });
    return;
  }
  mode.value = (await studio.start(next)) ? 'studio' : 'failed';
}

async function startOwn(own: ApplyVacancy) {
  // Kept for this tab, so a refresh of the gallery does not lose what was filled in.
  try {
    sessionStorage.setItem(APPLY_VACANCY_STORAGE_KEY, JSON.stringify(own));
  } catch {
    // The gallery opens all the same.
  }
  await navigateTo(APPLY_NEW_ROUTE, { replace: true });
  await startFor(own);
}

async function choose(template: ApplyTemplate) {
  await studio.choose(template);
}

async function begin(withAyla: boolean) {
  const id = vacancy.value?.id;
  if (!id || isBeginning.value) return;
  isBeginning.value = true;
  const ok = await studio.begin(withAyla);
  isBeginning.value = false;
  if (!ok) return;
  forget();
  await navigateTo(applyRoute(id, 'cv'), { replace: true });
  if (withAyla) void studio.fillWithAyla();
}

function back() {
  if (isChoosingContent.value) state.value.stage = 'gallery';
  else if (mode.value === 'studio') confirm.value?.open();
  else void navigateTo(APPLY_LIST_ROUTE);
}

function stop() {
  forget();
  studio.reset();
  void navigateTo(APPLY_LIST_ROUTE);
}

onMounted(() => {
  const next = route.query.zelf ? null : handedOver();
  if (next) void startFor(next);
  else mode.value = 'own';
});
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface">
    <header class="flex shrink-0 items-center gap-3 px-4 pb-2 pt-5 sm:px-6">
      <LayoutMenuLogo />
      <button
        type="button"
        :class="APPLY_ROUND_BUTTON"
        :aria-label="isChoosingContent ? APPLY_OTHER_DESIGN : APPLY_BACK_TO_APPLICATIONS"
        :title="isChoosingContent ? APPLY_OTHER_DESIGN : APPLY_BACK_TO_APPLICATIONS"
        @click="back"
      >
        <LayoutPaveIcon name="arrowLeft" class="size-4" />
      </button>
      <h1 class="min-w-0 flex-1 truncate text-center font-heading text-lg font-semibold text-heading">{{ title }}</h1>
      <span class="size-11 shrink-0" aria-hidden="true" />
    </header>

    <div class="flex flex-1 flex-col gap-5 px-4 pb-6 pt-2 sm:px-6">
      <p v-if="mode === 'loading'" role="status" class="py-16 text-center text-sm text-subtle">{{ APPLY_LOADING }}</p>

      <div v-else-if="mode === 'failed'" class="flex flex-col items-center gap-3 py-16 text-center">
        <p class="max-w-100 text-sm text-subtle">{{ state.problem ?? APPLY_OPEN_FAILED }}</p>
        <button v-if="handedOver()" type="button" :class="APPLY_LINK_BUTTON" @click="startFor(handedOver()!)">{{ APPLY_RETRY }}</button>
      </div>

      <ApplyNewForm v-else-if="mode === 'own'" @start="startOwn" />

      <template v-else>
        <ApplyStepper :current="isChoosingContent ? 1 : 0" />
        <ApplyProblem />
        <ApplyContentStep v-if="isChoosingContent" :is-beginning="isBeginning" @begin="begin" />
        <ApplyGallery v-else @choose="choose" />
      </template>
    </div>

    <ApplyMeasurer />
    <LayoutConfirmSheet ref="confirm" :title="APPLY_STOP_QUESTION" :message="APPLY_STOP_HINT" :confirm-label="APPLY_STOP" :cancel-label="APPLY_GO_ON" @confirm="stop" />
  </div>
</template>
