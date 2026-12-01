<script setup lang="ts">
// A practice interview is going on (iOS VacancyPracticeBar): for which vacancy, and a way to stop with a summary.
const vacancyChat = useVacancyChat();
const conversation = useAylaConversation();
const practice = computed(() => vacancyChat.state.value.practice);
</script>

<template>
  <div
    v-if="practice"
    class="mx-auto flex max-w-full items-center gap-2 rounded-full border border-card-line bg-white py-1 pl-3.5 pr-1"
  >
    <PaveAssetIcon name="IconChatBubbleLeftEllipsisOutline" class="size-4 text-brand" />
    <p translate="no" class="truncate text-xs font-medium text-heading">{{ vacancyPracticeTitle(practice) }}</p>
    <button
      type="button"
      :disabled="conversation.state.value.isWriting"
      class="min-h-9 rounded-full px-3 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
      @click="vacancyChat.stopPractice()"
    >
      {{ VACANCY_PRACTICE_STOP }}
    </button>
  </div>
</template>
