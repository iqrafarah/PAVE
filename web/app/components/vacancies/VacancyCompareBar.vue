<script setup lang="ts">
// Under the vacancies while you pick some to compare (iOS VacancyCompareBar): with two or three, Ayla compares them.
defineProps<{
  count: number;
}>();

const emit = defineEmits<{
  compare: [];
  clear: [];
}>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 rounded-2xl border border-card-line bg-white p-2 pl-4">
    <p role="status" class="mr-auto text-sm font-medium text-subtle">
      {{ count < 2 ? VACANCY_COMPARE_HINT : count >= VACANCY_COMPARE_MAX ? VACANCY_COMPARE_FULL : '' }}
    </p>
    <button
      type="button"
      class="min-h-10 rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('clear')"
    >
      {{ VACANCY_COMPARE_CLEAR }}
    </button>
    <button
      v-if="count >= 2"
      type="button"
      class="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      @click="emit('compare')"
    >
      <LayoutAylaGlyph class="h-3.5 w-3" />
      {{ vacancyCompareButton(count) }}
    </button>
  </div>
</template>
