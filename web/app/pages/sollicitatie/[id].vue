<script setup lang="ts">
import type { ApplyDocument } from '~/types/apply';
import type { Vacancy } from '~/types/ayla';

// Mijn sollicitatie (iOS ApplicationHubView): where an application stands, with its deadline, note and timeline, and the
// way into the editor of the CV and the letter (?bewerk=cv or ?bewerk=brief), so the back button works.
type Mode = 'loading' | 'ready' | 'missing' | 'failed' | 'unavailable';

const route = useRoute();
const studio = useApplicationStudio();
const applications = useApplications();
const mode = ref<Mode>('loading');
const vacancyChat = useVacancyChat();
useScreenChat();

const id = computed(() => String(route.params.id ?? ''));
const editing = computed(() => applyEditDocument(route.query[APPLY_EDIT_QUERY]));
const vacancy = computed(() => studio.draft.value?.vacancy ?? null);

useHead({ title: () => `${vacancy.value ? `${vacancy.value.title} · ` : ''}${paveTranslate(APPLY_HUB_TITLE)} - PAVE` });

async function load() {
  const open = studio.state.value.isKept && studio.draft.value?.vacancy.id === id.value ? studio.draft.value : null;
  if (!open) mode.value = 'loading';
  if (!(await applications.load())) {
    // Just begun here and the account cannot be read right now: what is on the screen is still the latest.
    if (open) return;
    mode.value = applications.state.value.status === 'unavailable' ? 'unavailable' : 'failed';
    return;
  }
  const kept = applications.find(id.value);
  if (!kept) {
    // Deleted here or on the iPhone: it is gone, also from the studio.
    if (open) studio.reset();
    mode.value = 'missing';
    return;
  }
  // The one changed last wins (iOS ApplicationDraftSync): a change made on the iPhone meanwhile replaces what was open.
  if (open && open.updatedAt >= kept.updatedAt - 1) {
    mode.value = 'ready';
    return;
  }
  if (open) studio.reset();
  await studio.open(kept);
  if (!studio.state.value.messages.length) studio.say(applySaidOpened(kept.vacancy.company));
  // Opening starts on the CV; a link straight to the letter shows the letter.
  if (editing.value) studio.showDocument(editing.value);
  mode.value = 'ready';
}

/** Back on this tab: what changed on the iPhone in the meantime shows. */
function refresh() {
  if (document.visibilityState === 'visible' && mode.value === 'ready') void load();
}

function edit(document: ApplyDocument) {
  void navigateTo(applyRoute(id.value, document));
}

watch(editing, (document) => {
  if (document) studio.showDocument(document);
  else studio.select(null);
}, { immediate: true });
// Ayla's field under Mijn sollicitatie: a question typed there is about this vacancy.
watch(
  () => (mode.value === 'ready' && !editing.value ? vacancy.value : null),
  (open) => (vacancyChat.state.value.open = open as Vacancy | null),
  { immediate: true },
);
onBeforeUnmount(() => (vacancyChat.state.value.open = null));

watch(id, () => void load());
onMounted(() => {
  void load();
  document.addEventListener('visibilitychange', refresh);
});
onBeforeUnmount(() => document.removeEventListener('visibilitychange', refresh));
</script>

<template>
  <ApplyWorkspace v-if="mode === 'ready' && editing" />

  <div v-else class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView screen="vacancies">
      <template #empty>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-surface pb-[max(10rem,var(--ayla-float-height,10rem))]">
    <header class="flex shrink-0 items-center gap-3 px-4 pb-2 pt-5 sm:px-6">
      <LayoutMenuLogo />
      <NuxtLink :to="APPLY_LIST_ROUTE" :class="APPLY_ROUND_BUTTON" :aria-label="APPLY_BACK_TO_APPLICATIONS" :title="APPLY_BACK_TO_APPLICATIONS">
        <PaveAssetIcon name="IconArrowLeft" class="size-4" />
      </NuxtLink>
      <h1 class="min-w-0 flex-1 truncate text-center font-heading text-2xl font-semibold text-brand max-sm:text-xl">{{ APPLY_HUB_TITLE }}</h1>
      <span class="size-11 shrink-0" aria-hidden="true" />
    </header>

    <div class="mx-auto flex w-full max-w-250 flex-1 flex-col gap-5 px-4 pb-10 pt-4 sm:px-6">
      <p v-if="mode === 'loading'" role="status" class="py-16 text-center text-sm text-subtle">{{ APPLY_LOADING }}</p>
      <VacancyEmptyState v-else-if="mode === 'unavailable'" icon="IconBriefcase" icon-class="size-6" :title="APPLY_APPLICATIONS_TITLE" :message="APPLY_NOT_AVAILABLE" class="py-16" />
      <div v-else-if="mode === 'failed'" class="flex flex-col items-center gap-3 py-16 text-center">
        <p class="text-sm text-subtle">{{ APPLY_LOAD_FAILED }}</p>
        <button type="button" :class="APPLY_LINK_BUTTON" @click="load">{{ APPLY_RETRY }}</button>
      </div>
      <VacancyEmptyState v-else-if="mode === 'missing'" icon="IconBriefcase" icon-class="size-6" :title="APPLY_NOT_FOUND_TITLE" :message="APPLY_NOT_FOUND" class="py-16">
        <NuxtLink :to="APPLY_LIST_ROUTE" :class="APPLY_LINK_BUTTON" class="mt-4 flex items-center">{{ APPLY_BACK_TO_APPLICATIONS }}</NuxtLink>
      </VacancyEmptyState>
      <template v-else>
        <p v-if="studio.state.value.save === 'failed'" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ APPLY_SAVE_FAILED }}</p>
        <ApplyProblem />
        <ApplyHub @edit="edit" />
      </template>
    </div>
  </div>
      </template>
    </AylaChatView>
  </div>
</template>
