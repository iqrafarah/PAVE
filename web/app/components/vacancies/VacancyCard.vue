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
  // Something is being compared: the card shows a circle to pick it, and a tap picks it.
  isComparing?: boolean;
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
    :class="isChosen ? 'border-2 border-brand' : 'border-card-line'"
    class="relative isolate flex h-full flex-col gap-3 rounded-2xl border bg-white p-4"
  >
    <!-- Capped in width, so a card as wide as the page keeps its colour in the corner. -->
    <span
      :class="tint ?? VACANCY_TINTS[0]"
      class="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full max-w-80 rounded-2xl bg-linear-to-br to-transparent to-45% opacity-75"
      aria-hidden="true"
    />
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
      <span v-if="isChosen" class="sr-only">{{ VACANCY_ACTION_COMPARE_CHOSEN }}</span>
    </div>
    <VacancySaveButton :vacancy="vacancy" class="absolute right-2 top-2" />
    <span
      v-if="isComparing"
      :class="isChosen ? 'bg-brand text-white' : 'border-2 border-subtle/60 bg-white'"
      class="pointer-events-none absolute -left-1.5 -top-1.5 flex size-6.5 items-center justify-center rounded-full shadow"
      aria-hidden="true"
    >
      <PaveAssetIcon v-if="isChosen" name="IconCheckBadgeOutline" class="size-3.5" />
    </span>
  </article>
</template>
