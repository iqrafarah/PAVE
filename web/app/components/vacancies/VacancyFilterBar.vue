<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';
import type { VacancyFilter } from '~/utils/vacancies/vacancy';

// Narrowing down and ordering the vacancies (iOS VacancyFilterBar and VacancyFilterSheet). On the web the choices
// are chips that open in place, as in the vault, instead of a panel from below.
const props = defineProps<{
  vacancies: Vacancy[];
  shown: number;
}>();

const filter = defineModel<VacancyFilter>({ required: true });

const isOpen = ref(false);
const panelId = useId();
const orderId = useId();
const cities = computed(() => vacancyCities(props.vacancies));
const active = computed(() => activeVacancyFilters(filter.value));

const groups = computed(() => [
  ...(cities.value.length > 1
    ? [
        {
          title: VACANCY_FILTER_PLACE,
          hint: null,
          choices: [
            { label: VACANCY_FILTER_ALL, isOn: filter.value.city === null, set: () => (filter.value = { ...filter.value, city: null }) },
            ...cities.value.map((city) => ({
              label: city,
              isOn: filter.value.city === city,
              set: () => (filter.value = { ...filter.value, city }),
            })),
          ],
        },
      ]
    : []),
  {
    title: VACANCY_FILTER_HOURS,
    hint: null,
    choices: [
      { label: VACANCY_FILTER_ALL, isOn: filter.value.employment === null, set: () => (filter.value = { ...filter.value, employment: null }) },
      { label: VACANCY_FULL_TIME, isOn: filter.value.employment === 'fullTime', set: () => (filter.value = { ...filter.value, employment: 'fullTime' as const }) },
      { label: VACANCY_PART_TIME, isOn: filter.value.employment === 'partTime', set: () => (filter.value = { ...filter.value, employment: 'partTime' as const }) },
    ],
  },
  {
    title: VACANCY_FILTER_EMPLOYER,
    hint: VACANCY_EMPLOYER_HINT,
    choices: [
      { label: VACANCY_FILTER_ALL, isOn: filter.value.employer === 'any', set: () => (filter.value = { ...filter.value, employer: 'any' as const }) },
      { label: VACANCY_EMPLOYER_DIRECT, isOn: filter.value.employer === 'direct', set: () => (filter.value = { ...filter.value, employer: 'direct' as const }) },
      { label: VACANCY_EMPLOYER_AGENCY, isOn: filter.value.employer === 'agency', set: () => (filter.value = { ...filter.value, employer: 'agency' as const }) },
    ],
  },
]);

function clear() {
  filter.value = emptyVacancyFilter(filter.value.order);
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <p role="status" class="mr-auto text-sm font-medium text-subtle">{{ vacancyShown(shown, vacancies.length) }}</p>
      <label :for="orderId" class="sr-only">{{ VACANCY_ORDER_LABEL }}</label>
      <select
        :id="orderId"
        :value="filter.order"
        class="min-h-10 rounded-full border border-card-line bg-white px-3 text-sm font-semibold text-heading focus-visible:outline-2 focus-visible:outline-brand"
        @change="filter = { ...filter, order: ($event.target as HTMLSelectElement).value === 'bestMatch' ? 'bestMatch' : 'asFound' }"
      >
        <option value="asFound">{{ VACANCY_ORDER_AS_FOUND }}</option>
        <option value="bestMatch">{{ VACANCY_ORDER_BEST_MATCH }}</option>
      </select>
      <button
        type="button"
        :aria-expanded="isOpen"
        :aria-controls="panelId"
        :class="active ? 'border-brand text-brand' : 'border-card-line text-heading'"
        class="inline-flex min-h-10 items-center gap-2 rounded-full border bg-white px-3.5 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
        @click="isOpen = !isOpen"
      >
        <PaveAssetIcon name="IconFunnelSolid" class="size-4" />
        {{ vacancyFilterCount(active) }}
      </button>
    </div>

    <div v-if="isOpen" :id="panelId" class="flex flex-col gap-4 rounded-2xl border border-card-line bg-white p-4">
      <fieldset v-for="group in groups" :key="group.title" class="flex flex-col gap-2">
        <legend class="mb-2 text-sm font-medium text-subtle">{{ group.title }}</legend>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="choice in group.choices"
            :key="choice.label"
            type="button"
            :aria-pressed="choice.isOn"
            :class="choice.isOn ? 'border-brand bg-brand text-white' : 'border-card-line bg-white text-heading hover:bg-surface'"
            class="min-h-9 rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="choice.set()"
          >
            {{ choice.label }}
          </button>
        </div>
        <p v-if="group.hint" class="text-xs text-subtle">{{ group.hint }}</p>
      </fieldset>
      <button
        type="button"
        :disabled="!active"
        class="min-h-10 self-start rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
        @click="clear"
      >
        {{ VACANCY_FILTER_CLEAR }}
      </button>
    </div>
  </div>
</template>
