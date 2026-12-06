<script setup lang="ts">
// How well a vacancy matches, as a small ring and a percentage (iOS VacancyMatchBadge). An estimate, and it says so.
const props = defineProps<{
  percent: number;
}>();

const RADIUS = 6.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// A low match is quiet instead of the colour of a good one: 0% is not a failure, it is what is not in your vault yet.
const isLow = computed(() => props.percent < 40);
const dash = computed(() => `${(Math.min(Math.max(props.percent, 0), 100) / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`);
</script>

<template>
  <span
    :class="isLow ? 'text-subtle' : 'text-brand'"
    class="inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full bg-white/90 px-2.5 text-xs font-semibold tabular-nums"
    :title="VACANCY_MATCH_HINT"
  >
    <svg viewBox="0 0 16 16" class="size-4 -rotate-90" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
      <circle cx="8" cy="8" :r="RADIUS" class="opacity-20" />
      <circle cx="8" cy="8" :r="RADIUS" stroke-linecap="round" :stroke-dasharray="dash" />
    </svg>
    {{ vacancyMatch(percent) }}
    <span class="sr-only">({{ VACANCY_MATCH_HINT }})</span>
  </span>
</template>
