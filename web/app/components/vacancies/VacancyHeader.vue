<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// Who, where and what it pays, at the top of a vacancy card and of the vacancy itself (iOS VacancyHeader).
const props = defineProps<{
  vacancy: Vacancy;
  // The vacancy itself also says when the source last saw it, and its title is the heading of the page.
  isDetail?: boolean;
}>();

const employmentText = computed(() => getEmploymentText(props.vacancy.employment));
const salaryText = computed(() => (props.vacancy.salary ? formatMonthlySalary(props.vacancy.salary) : null));
const posted = computed(() => (props.isDetail && props.vacancy.postedAt ? vacancyPosted(props.vacancy.postedAt) : null));
</script>

<template>
  <div class="flex items-start gap-3.5">
    <VacancyCompanyLogo :vacancy="vacancy" />
    <div class="min-w-0 flex-1 pt-1">
      <p v-if="vacancy.source === 'example'" class="mb-1 text-xs font-medium text-warning">{{ VACANCY_EXAMPLE }}</p>
      <component
        :is="isDetail ? 'h2' : 'h3'"
        translate="no"
        :class="isDetail ? 'font-heading text-xl' : 'text-base'"
        class="break-words font-semibold text-heading"
      >
        {{ vacancy.title }}
      </component>
      <ul class="mt-2.5 flex flex-col gap-1.5 text-sm text-subtle">
        <li class="flex items-center gap-2">
          <PaveAssetIcon name="IconBuilding" class="h-3.75 w-4.5 shrink-0 text-brand" />
          <span class="sr-only">Bedrijf:</span>
          <span translate="no" class="min-w-0 break-words">{{ getCompanyLine(vacancy) }}</span>
        </li>
        <li v-if="employmentText" class="flex items-center gap-2">
          <PaveAssetIcon name="IconBriefcase" class="h-3.75 w-4.5 shrink-0 text-brand" />
          <span class="sr-only">Uren:</span>
          {{ employmentText }}
        </li>
        <li v-if="salaryText" class="flex items-center gap-2">
          <PaveAssetIcon name="IconEuro" class="h-3.75 w-4.5 shrink-0 text-brand" />
          <span class="sr-only">Salaris:</span>
          {{ salaryText }}
        </li>
        <li v-if="posted" class="flex items-center gap-2">
          <PaveAssetIcon name="IconVaultCalendarOutline" class="size-4.5 text-brand" />
          {{ posted }}
        </li>
      </ul>
    </div>
  </div>
</template>
