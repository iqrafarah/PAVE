<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// A list of vacancy cards with its filter (iOS VacancyList, without the tabs): one column on a phone, two or three
// on a wide screen. Under it where the vacancies come from.
const props = defineProps<{
  vacancies: Vacancy[];
  // Picked to compare; undefined where comparing is not offered.
  chosenIds?: string[];
}>();

const emit = defineEmits<{
  open: [vacancy: Vacancy];
  ask: [vacancy: Vacancy];
}>();

const filter = ref(emptyVacancyFilter());
const stagger = useStagger();
const shown = computed(() => applyVacancyFilter(filter.value, props.vacancies));
const sources = computed(() => [...new Set(shown.value.map((vacancy) => vacancySource(vacancy.source)).filter(Boolean))]);

/** A vacancy keeps its colour when the list is filtered or ordered. */
function tintOf(vacancy: Vacancy) {
  const index = props.vacancies.findIndex((entry) => entry.id === vacancy.id);
  return VACANCY_TINTS[Math.max(index, 0) % VACANCY_TINTS.length];
}

defineExpose({ tintOf });
</script>

<template>
  <div class="flex flex-col gap-4">
    <VacancyFilterBar v-if="vacancies.length > 1" v-model="filter" :vacancies="vacancies" :shown="shown.length" />
    <div v-if="!shown.length && vacancies.length" class="flex flex-col items-center gap-4 py-6">
      <VacancyEmptyState icon="IconBriefcase" icon-class="size-6" :title="VACANCY_FILTER_NONE" :message="VACANCY_FILTER_NONE_HINT" />
      <button
        type="button"
        class="min-h-10 rounded-full border border-card-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
        @click="filter = emptyVacancyFilter(filter.order)"
      >
        {{ VACANCY_FILTER_CLEAR }}
      </button>
    </div>
    <!-- The cards come up one after another; with a filter the others move to their new place. -->
    <TransitionGroup
      tag="ul"
      name="motion-cards"
      appear
      class="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-3.5"
      @before-enter="stagger.onBeforeEnter"
      @after-enter="stagger.onAfterEnter"
    >
      <li v-for="vacancy in shown" :key="vacancy.id">
        <VacancyCard
          :vacancy="vacancy"
          :tint="tintOf(vacancy)"
          :is-chosen="chosenIds?.includes(vacancy.id)"
          :is-comparing="Boolean(chosenIds?.length)"
          @open="emit('open', vacancy)"
          @ask="emit('ask', vacancy)"
        />
      </li>
    </TransitionGroup>
    <p v-if="sources.length" class="text-center text-xs text-subtle">{{ sources.join(' · ') }}</p>
  </div>
</template>
