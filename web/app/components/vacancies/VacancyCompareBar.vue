<script setup lang="ts">
// A pill at the bottom while you pick vacancies to compare (iOS VacancyCompareBar): how many, and with two or three
// one button to compare them.
defineProps<{
  count: number;
}>();

const emit = defineEmits<{
  compare: [];
  clear: [];
}>();
</script>

<template>
  <div class="sticky bottom-3 z-10 mx-auto flex w-full max-w-md items-center gap-2 rounded-full border border-card-line bg-white p-2 pl-5 shadow-lg">
    <p role="status" class="mr-auto flex flex-col leading-tight">
      <span class="text-sm font-semibold text-heading">{{ vacancyCompareChosen(count) }}</span>
      <span v-if="count < 2" class="text-xs text-subtle">{{ VACANCY_COMPARE_HINT }}</span>
      <span v-else-if="count >= VACANCY_COMPARE_MAX" class="text-xs text-subtle">{{ VACANCY_COMPARE_FULL }}</span>
    </p>
    <button
      v-if="count >= 2"
      type="button"
      class="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      @click="emit('compare')"
    >
      <LayoutAylaGlyph class="h-3.5 w-3" />
      {{ VACANCY_ACTION_COMPARE }}
    </button>
    <button
      type="button"
      :aria-label="VACANCY_COMPARE_CLEAR"
      class="flex size-10 items-center justify-center rounded-full bg-surface text-subtle hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('clear')"
    >
      <PaveAssetIcon name="IconXMark" class="size-3" />
    </button>
  </div>
</template>
