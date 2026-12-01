<script setup lang="ts">
import type { VacancyIconName } from '~/utils/vacancies/vacancyIcons';

// An outline icon in the current text colour. `filled` colours the shape in, for the bookmark of a saved vacancy.
defineProps<{
  name: VacancyIconName;
  filled?: boolean;
}>();
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="shrink-0"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="VACANCY_ICONS[name]" />
  </svg>
</template>
