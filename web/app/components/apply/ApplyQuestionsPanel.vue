<script setup lang="ts">
// What Ayla asks where the CV is thin, each to answer, skip or take back (iOS ApplicationQuestionsSheet).
const studio = useApplicationStudio();
const state = computed(() => studio.state.value);
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-subtle">{{ APPLY_QUESTIONS_HINT }}</p>
    <p v-if="state.isAsking" role="status" class="py-6 text-center text-sm text-subtle">{{ APPLY_ASKING }}</p>
    <p v-else-if="state.questionsProblem" role="alert" class="rounded-xl bg-status-pending-surface p-3 text-sm text-status-pending">{{ state.questionsProblem }}</p>
    <p v-else-if="!state.questions.some((question) => question.state.kind !== 'skipped')" class="py-6 text-center text-sm text-subtle">{{ APPLY_NO_QUESTIONS }}</p>
    <ul v-else class="flex flex-col gap-3">
      <ApplyQuestionCard v-for="question in state.questions" :key="question.id" :question="question" />
    </ul>
    <button v-if="!state.isAsking" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2 self-start" @click="studio.askQuestions()">{{ APPLY_ASK_ON }}</button>
  </div>
</template>
