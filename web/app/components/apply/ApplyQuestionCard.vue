<script setup lang="ts">
import type { ApplyQuestion } from '~/types/apply';

// One question from Ayla: what it is about, a line to answer in, and after that what the CV says now, with a way back
// and a way to keep the answer with the evidence in the vault (iOS ApplicationQuestionCard).
const props = defineProps<{ question: ApplyQuestion }>();

const studio = useApplicationStudio();
const answerId = useId();
const isWorking = computed(() => props.question.state.kind === 'working');
const item = computed(() => studio.item(props.question.sourceItemID));
</script>

<template>
  <li v-if="question.state.kind !== 'skipped'" :class="APPLY_CARD" class="flex flex-col items-start gap-3 p-4">
    <div class="flex flex-col gap-1">
      <span class="text-xs font-semibold text-subtle">{{ applyQuestionAbout(question.title) }}</span>
      <label :for="answerId" class="text-sm font-semibold text-heading">{{ question.text }}</label>
    </div>

    <template v-if="question.state.kind === 'open' || isWorking">
      <textarea
        :id="answerId"
        :value="question.answer"
        rows="2"
        maxlength="400"
        :placeholder="APPLY_ANSWER_PROMPT"
        :disabled="isWorking"
        :class="APPLY_FIELD"
        class="resize-y py-2.5"
        @input="studio.setAnswer(question.id, ($event.target as HTMLTextAreaElement).value)"
      />
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" :class="APPLY_PRIMARY_BUTTON" :disabled="!question.answer.trim() || isWorking" :aria-busy="isWorking" @click="studio.answer(question.id)">
          {{ isWorking ? APPLY_AYLA_WRITING : APPLY_WORK_IN }}
        </button>
        <button type="button" :class="APPLY_LINK_BUTTON" :disabled="isWorking" @click="studio.skip(question.id)">{{ APPLY_SKIP }}</button>
      </div>
    </template>

    <template v-else>
      <div class="flex w-full flex-col gap-1 rounded-xl bg-tint p-3">
        <span class="text-xs font-semibold text-brand">{{ APPLY_WORKED_IN }}</span>
        <p class="break-words text-sm text-heading">{{ studio.entry(question.entryId)?.description }}</p>
      </div>
      <button type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" @click="studio.undoAnswer(question.id)">{{ APPLY_UNDO }}</button>
      <!-- Nothing goes to the vault by itself: the user says so, knowing what it does to verified evidence. -->
      <p v-if="question.isKept" class="text-xs font-semibold text-brand">{{ APPLY_KEPT_IN_VAULT }}</p>
      <div v-else class="flex flex-col items-start gap-2">
        <p class="text-xs text-subtle">{{ item?.status === 'verified' ? APPLY_KEEP_VERIFIED_HINT : APPLY_KEEP_HINT }}</p>
        <button type="button" :class="APPLY_SECONDARY_BUTTON" :disabled="question.isKeeping" @click="studio.keepInVault(question.id)">{{ APPLY_KEEP_IN_VAULT }}</button>
      </div>
    </template>
  </li>
</template>
