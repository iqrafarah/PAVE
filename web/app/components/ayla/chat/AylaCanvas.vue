<script setup lang="ts">
import type { ChatMessage } from '~/types/ayla';

const props = defineProps<{
  // Ayla's newest message; its cards and suggestions are shown here, the conversation itself in the history panel.
  latestAnswer: ChatMessage | null;
  isWriting: boolean;
  // Ayla is reading an attachment (or the composer is reading a file): the only time this panel shows a loader.
  isReadingFiles: boolean;
  conversationId: string | null;
}>();

const reply = computed(() => props.latestAnswer?.reply ?? null);
const vacancyBlocks = computed(() => getVacancyBlocks(reply.value));
const vacancies = computed(() => vacancyBlocks.value.flatMap((block) => block.items));
const hasEmptySearch = computed(() => vacancyBlocks.value.length > 0 && vacancies.value.length === 0);
const memorySuggestions = computed(() => reply.value?.memories ?? []);
// Ayla proposes changes to the plan of this chat; the card asks before anything changes.
const planEdit = computed(() => (reply.value?.planEdit?.changes.length ? reply.value.planEdit : null));// When Ayla offers to add evidence, the Ja/Nee bar under her answer is the way in, not a button in the middle.
const navigation = computed(() => (offersToAddEvidence(reply.value) ? null : (reply.value?.navigation ?? null)));
// "Gebaseerd op" (AylaUsedMemories) is not shown for now, at the product owner's request.
const hasExtras = computed(
  () => memorySuggestions.value.length > 0 || Boolean(navigation.value) || Boolean(planEdit.value),
);
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 sm:px-13.25">
    <AylaDataLoader v-if="isReadingFiles" class="-mx-4 h-full sm:-mx-13.25" />
    <!-- Ayla's vacancies stay in the middle while the chat goes on about them; a vacancy opens in the same place. -->
    <template v-else>
      <VacancyPracticeBar class="mt-4 shrink-0" />
      <VacancyChatBoard class="shrink-0" />
    </template>

    <template v-if="!isReadingFiles && latestAnswer && !isWriting">
      <div v-if="hasEmptySearch" class="flex h-full items-center justify-center">
        <AylaPixelLoader mode="empty" :label="AYLA_NOTHING_FOUND" />
      </div>
      <div v-if="hasExtras" class="mx-auto mt-6 flex max-w-135 flex-col gap-4">
        <PlanEditCard v-if="planEdit" :key="planEdit.id" :edit="planEdit" />        <AylaNavigationButton v-if="navigation" :screen="navigation.screen" />
        <AylaMemorySuggestion
          v-if="memorySuggestions.length"
          :suggestions="memorySuggestions"
          :conversation-id="conversationId"
          :message-id="latestAnswer.id"
        />
      </div>
    </template>
  </div>
</template>
