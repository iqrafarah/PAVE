<script setup lang="ts">
import type { Vacancy, VacancyTask } from '~/types/ayla';

// Ayla's vacancies in the middle of the chat (iOS: the panel over the chat): the newest search of this chat as cards,
// and one vacancy in the same place when you open it. After the chat moves on, the cards fold into one line.
const conversation = useAylaConversation();
const vacancyChat = useVacancyChat();
const saved = useSavedVacancies();
const { openId, open } = useOpenVacancy();
const { apply } = useVacancyApply();
const listRef = useTemplateRef<{ tintOf: (vacancy: Vacancy) => string | undefined }>('list');

const messages = computed(() => conversation.state.value.messages);
/** The newest search in this chat: what Ayla found, what she searched for and which data she used. */
const latest = computed(() => {
  for (let index = messages.value.length - 1; index >= 0; index -= 1) {
    const found = latestVacancySearch(messages.value[index]?.reply ?? null);
    if (found) return { ...found, isNewest: index === messages.value.length - 1 };
  }
  return null;
});
const vacancies = computed(() => latest.value?.vacancies ?? []);
const opened = computed(() => vacancies.value.find((vacancy) => vacancy.id === openId.value) ?? null);
const isUnfolded = ref(false);
const showsCards = computed(() => Boolean(latest.value?.isNewest) || isUnfolded.value);
const compareIds = computed(() => vacancyChat.state.value.compareIds.filter((id) => vacancies.value.some((vacancy) => vacancy.id === id)));
const chosen = computed(() => vacancies.value.filter((vacancy) => compareIds.value.includes(vacancy.id)));
const canChoose = computed(() => compareIds.value.length < VACANCY_COMPARE_MAX);

function runTask(task: Exclude<VacancyTask, 'compare'>, vacancy: Vacancy) {
  if (task === 'prepare') apply(vacancy);
  else vacancyChat.runTask(task, [vacancy]);
}

// The open vacancy goes along with every question, so "past deze bij mij?" is about that one.
watch(opened, (vacancy) => (vacancyChat.state.value.open = vacancy), { immediate: true });
watch(() => conversation.state.value.conversationId, () => {
  isUnfolded.value = false;
  vacancyChat.state.value.compareIds = [];
});
onMounted(() => {
  if (saved.state.value.status === 'idle') saved.load();
});
onBeforeUnmount(() => (vacancyChat.state.value.open = null));
</script>

<template>
  <section v-if="vacancies.length" :aria-label="VACANCIES_TITLE" class="flex flex-col gap-4 pt-4">
    <p v-if="saved.state.value.problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
      {{ saved.state.value.problem }}
    </p>

    <VacancyDetail
      v-if="opened"
      :key="opened.id"
      :vacancy="opened"
      :tint="listRef?.tintOf(opened)"
      shows-compare
      :is-chosen="compareIds.includes(opened.id)"
      :can-choose="canChoose"
      @back="open(null)"
      @ask="vacancyChat.ask(vacancyAsk(opened))"
      @ask-gap="vacancyChat.ask(vacancyGapAsk($event, opened))"
      @task="runTask($event, opened)"
      @toggle-compare="vacancyChat.toggleCompare(opened)"
    />

    <button
      v-else-if="!showsCards"
      type="button"
      class="mx-auto flex min-h-11 items-center gap-2.5 rounded-full border border-card-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
      aria-expanded="false"
      @click="isUnfolded = true"
    >
      <VacancyIcon name="briefcase" class="size-4.5 text-brand" />
      {{ vacancyFoundCount(vacancies.length) }}
      <VacancyIcon name="chevronDown" class="size-3.5 text-subtle" />
    </button>

    <!-- Kept while a vacancy is open, so its colour and the filter are still there on the way back. -->
    <div v-show="!opened && showsCards" class="flex flex-col gap-4">
      <VacancySearchSummary :search="latest?.search ?? null" :used-data="latest?.usedData ?? []" />
      <VacancyList
        ref="list"
        :vacancies="vacancies"
        :chosen-ids="compareIds"
        @open="open($event.id)"
        @ask="vacancyChat.ask(vacancyAsk($event))"
      />
    </div>

    <VacancyCompareBar
      v-if="compareIds.length"
      :count="compareIds.length"
      @compare="vacancyChat.runTask('compare', chosen)"
      @clear="vacancyChat.state.value.compareIds = []"
    />
    <p class="sr-only" aria-live="polite">{{ saved.state.value.announcement }}</p>
  </section>
</template>
