<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';
import type { ApplyVacancy } from '~/types/apply';

// The vacancy this CV and letter are for, as one wide card above the work: the logo, the job, the company and place, the
// hours and the salary when the vacancy says them, and what the user still misses for it.
const props = defineProps<{ vacancy: ApplyVacancy }>();

const place = computed(() => [props.vacancy.company, props.vacancy.city].filter(Boolean).join(' · '));
const hours = computed(() => getEmploymentText(props.vacancy.employment as Vacancy['employment']));
const salary = computed(() => {
  const amount = props.vacancy.salary;
  return amount ? formatMonthlySalary({ ...amount, currency: 'EUR' }) : null;
});
const missing = computed(() => [...new Set(props.vacancy.skillGap.map((link) => link.skill).filter(Boolean))].slice(0, 4));
</script>

<template>
  <section :class="APPLY_CARD" class="flex w-full shrink-0 items-stretch overflow-hidden" :aria-label="APPLY_THE_VACANCY">
    <span class="flex w-20 shrink-0 items-center justify-center bg-tint max-sm:w-16" aria-hidden="true">
      <ApplyCompanyLogo :logo-url="vacancy.logoUrl" :company="vacancy.company" :city="vacancy.city" :size="44" />
    </span>
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
      <div class="flex min-w-0 flex-1 basis-60 flex-col gap-1">
        <h2 class="break-words text-base font-semibold text-heading">{{ vacancy.title }}</h2>
        <p class="flex flex-wrap gap-x-4 gap-y-0.5 text-xs font-medium text-subtle">
          <span>{{ place }}</span>
          <span v-if="hours">{{ hours }}</span>
          <span v-if="salary">{{ salary }}</span>
        </p>
      </div>
      <div v-if="missing.length" class="flex min-w-0 flex-col gap-1">
        <h3 class="text-xs font-semibold text-heading">{{ APPLY_MISSING }}</h3>
        <ul class="flex flex-wrap gap-1.5">
          <li v-for="skill in missing" :key="skill" class="rounded-md bg-tint px-2 py-1 text-xs font-medium text-brand">{{ skill }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>
