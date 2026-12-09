<script setup lang="ts">
import type { ChatMessage } from '~/types/ayla';

const props = defineProps<{
  // Ayla's newest message; its cards and suggestions are shown here, the conversation itself in the history panel.
  latestAnswer: ChatMessage | null;
  isWriting: boolean;
  // Ayla is reading an attachment (or the composer is reading a file): the only time this panel shows a loader.
  isReadingFiles: boolean;
  conversationId: string | null;
  // How the evidence Ayla builds up in this chat stands: in the vault already, being saved, or offered in the tray.
  evidence?: { isAdded: boolean; isSaving: boolean; hidesChoices: boolean };
}>();

const emit = defineEmits<{
  addEvidence: [];
  fillEvidence: [];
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
const educations = computed(() => getEducations(reply.value));
const sources = computed(() => getSources(reply.value));
// What her answer puts ready for the calendar: a file to open, since the web writes to no calendar.
// A talk of the fair she said yes to for you comes with it (iOS opens the calendar for it).
const aylaActions = useAylaActions();
const calendarEvents = computed(() => [...getCalendarEvents(reply.value), ...aylaActions.calendarFor(props.conversationId)]);
const evidenceConcept = computed(() => (reply.value?.proposedAction?.kind === 'addVaultItem' ? (reply.value.proposedAction.vaultItem ?? null) : null));
const hasExtras = computed(
  () =>
    memorySuggestions.value.length > 0 ||
    Boolean(navigation.value) ||
    Boolean(planEdit.value) ||
    sources.value.length > 0 ||
    calendarEvents.value.length > 0 ||
    Boolean(evidenceConcept.value),
);
</script>

<template>
  <div class="ayla-canvas-scroll relative flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] px-4 pb-6 sm:px-13.25">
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
      <AylaEducationResults v-if="educations.length" class="pt-4" :educations="educations" :conversation-id="conversationId" />
      <div v-if="hasExtras" class="mx-auto mt-6 flex w-full max-w-135 flex-col gap-4">
        <AylaEvidenceConceptCard
          v-if="evidenceConcept"
          :item="evidenceConcept"
          :is-added="evidence?.isAdded ?? false"
          :is-saving="evidence?.isSaving ?? false"
          :hides-choices="evidence?.hidesChoices ?? false"
          @add="emit('addEvidence')"
          @fill-myself="emit('fillEvidence')"
        />
        <AylaCalendarCard v-for="(event, index) in calendarEvents" :key="`${latestAnswer.id}-${index}`" :title="event.title" :moment="event.moment" />
        <AylaSources v-if="sources.length" :sources="sources" />
        <PlanEditCard v-if="planEdit" :key="planEdit.id" :edit="planEdit" />
        <AylaNavigationButton v-if="navigation" :screen="navigation.screen" :item-id="navigation.itemId" :conversation-id="conversationId" />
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

<style scoped>
/* The page under Ayla's answer fades out at the edge instead of being cut off, so it reads as more to scroll. */
.ayla-canvas-scroll {
  mask-image: linear-gradient(to bottom, black calc(100% - 2rem), transparent);
}
</style>
