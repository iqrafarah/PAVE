<script setup lang="ts">
// What is on the CV, from the editor: the same list as before the start, with how long the CV is now (iOS
// ApplicationContentSheet).
const emit = defineEmits<{ questions: [] }>();

const studio = useApplicationStudio();
const state = computed(() => studio.state.value);
</script>

<template>
  <div class="flex flex-col items-start gap-5">
    <p class="text-sm text-subtle">{{ APPLY_WHAT_GOES_IN_EDITOR }}</p>
    <p v-if="state.isProposing" role="status" class="text-xs font-medium text-subtle">{{ APPLY_PROPOSING }}</p>
    <ApplyPageCounter v-else :pages="state.pages" @fit="studio.fitOnOnePage()" />
    <ApplyCoverageCard class="w-full" />
    <ApplyContentList class="w-full" />
    <button type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" :disabled="state.isProposing" @click="studio.propose()">{{ APPLY_BACK_TO_PROPOSAL }}</button>
    <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="emit('questions')">
      <LayoutAylaGlyph class="h-3.5 w-3" />
      {{ studio.openQuestions.value > 0 ? applyAylaAsks(studio.openQuestions.value) : APPLY_ASK_ON }}
    </button>
  </div>
</template>
