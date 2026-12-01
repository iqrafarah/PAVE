<script setup lang="ts">
import type { ApplyDocument } from '~/types/apply';

// Mijn sollicitatie (iOS ApplicationHubView): where an application stands, with its deadline, note and timeline, and the
// way into the editor of the CV and the letter (?bewerk=cv or ?bewerk=brief), so the back button works.
type Mode = 'loading' | 'ready' | 'missing' | 'failed' | 'unavailable';

const route = useRoute();
const studio = useApplicationStudio();
const applications = useApplications();
const mode = ref<Mode>('loading');

const id = computed(() => String(route.params.id ?? ''));
const editing = computed(() => applyEditDocument(route.query[APPLY_EDIT_QUERY]));
const vacancy = computed(() => studio.draft.value?.vacancy ?? null);

useHead({ title: () => `${vacancy.value ? `${vacancy.value.title} · ` : ''}${APPLY_HUB_TITLE} - PAVE` });

async function load() {
  // Just begun or still open: what is on the screen is newer than what the account gives back.
  if (studio.state.value.isKept && studio.draft.value?.vacancy.id === id.value) {
    mode.value = 'ready';
    return;
  }
  mode.value = 'loading';
  if (!(await applications.load())) {
    mode.value = applications.state.value.status === 'unavailable' ? 'unavailable' : 'failed';
    return;
  }
  const kept = applications.find(id.value);
  if (!kept) {
    mode.value = 'missing';
    return;
  }
  await studio.open(kept);
  if (!studio.state.value.messages.length) studio.say(applySaidOpened(kept.vacancy.company));
  // Opening starts on the CV; a link straight to the letter shows the letter.
  if (editing.value) studio.showDocument(editing.value);
  mode.value = 'ready';
}

function edit(document: ApplyDocument) {
  void navigateTo(applyRoute(id.value, document));
}

watch(editing, (document) => {
  if (document) studio.showDocument(document);
  else studio.select(null);
}, { immediate: true });
watch(id, () => void load());
onMounted(load);
</script>

<template>
  <ApplyWorkspace v-if="mode === 'ready' && editing" />

  <div v-else class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface">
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
