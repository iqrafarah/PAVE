<script setup lang="ts">
import AylaQuestionBubble from './AylaQuestionBubble.vue';
import type { ChatMessage } from '~/types/ayla';

// Ayla's newest message, just above the composer (Figma "Kluis doorzoeken" and "Geen resultaat").
const props = defineProps<{
  message: ChatMessage;
  canAnswerAgain: boolean;
  // The question with choices under this answer, if any.
  question?: string;
}>();

// Ayla's question goes under her answer, as in the design ("…Wil je iets toevoegen?"), unless she already said it.
const shownText = computed(() => {
  const question = props.question?.trim();
  if (!question || props.message.isWriting || props.message.text.includes(question)) return props.message.text;
  return `${props.message.text}\n\n${question}`;
});

const emit = defineEmits<{
  answerAgain: [];
}>();
</script>

<template>
  <div class="motion-keeps-fade group w-full max-w-135 animate-rise">
    <AylaMessageActions
      v-if="!message.isWriting"
      :text="message.text"
      :can-answer-again="canAnswerAgain"
      :read-aloud-id="message.id"
      is-aligned-right
      is-above
      is-always-visible
      @answer-again="emit('answerAgain')"
    />
    <AylaQuestionBubble :text="shownText" />
  </div>
</template>
