<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// A vacancy in a list (iOS VacancyCard): who, where and what it pays, how many of the skills Ayla found fit you, and
// the bookmark in the corner. The card opens the vacancy.
const props = defineProps<{
  vacancy: Vacancy;
  // A gradient class from VACANCY_TINTS.
  tint?: string;
  // Picked to compare; undefined where comparing is not offered.
  isChosen?: boolean;
}>();

const emit = defineEmits<{
  open: [];
  ask: [];
}>();

const total = computed(() => props.vacancy.matches.length + props.vacancy.skillGap.length);
const percent = computed(() => vacancyMatchPercent(props.vacancy));
</script>

<template>
  <article
    :class="[tint ?? VACANCY_TINTS[0], isChosen ? 'border-brand' : 'border-card-line']"
    class="relative flex h-full flex-col gap-3 rounded-2xl border bg-white bg-linear-to-bl to-transparent to-60% p-4"
  >
    <!-- The whole card opens the vacancy; the bookmark and Vraag Ayla sit above this button. -->
    <button
      type="button"
      class="flex flex-1 flex-col gap-3.5 rounded-xl pr-9 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      @click="emit('open')"
    >
      <VacancyHeader :vacancy="vacancy" />
      <span v-if="total" class="flex w-full flex-col gap-2">
        <span class="flex items-center justify-between gap-2">
          <span class="text-xs font-medium text-heading">{{ vacancyFitCount(vacancy.matches.length, total) }}</span>
          <VacancyMatchBadge v-if="percent !== null" :percent="percent" />
        </span>
        <VacancySkillChips :matches="vacancy.matches" :gaps="vacancy.skillGap" />
      </span>
      <span class="sr-only">{{ VACANCY_OPEN_HINT }}</span>
    </button>
    <div class="flex items-center justify-between gap-2">
      <VacancyAskButton @ask="emit('ask')" />
      <span v-if="isChosen" class="inline-flex items-center gap-1 text-xs font-semibold text-brand">
        <PaveAssetIcon name="IconCheckBadgeOutline" class="size-4" />
        {{ VACANCY_ACTION_COMPARE_CHOSEN }}
      </span>
    </div>
    <VacancySaveButton :vacancy="vacancy" class="absolute right-2 top-2" />
  </article>
</template>
