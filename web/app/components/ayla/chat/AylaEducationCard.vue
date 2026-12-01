<script setup lang="ts">
import type { AylaEducation } from '~/types/ayla';

// A study or course Ayla found (iOS EducationCard): what, where and how long, a few words from the school's page, the
// site, and a way into your plan. Built like the vacancy card, so results in a chat look alike.
const props = defineProps<{
  education: AylaEducation;
  // Whether this study already is a step of a plan.
  isInPlan: boolean;
  // The chat belongs to a plan: the study goes in as a step. Otherwise it becomes a plan of its own.
  hasPlan: boolean;
  isBusy: boolean;
}>();

const emit = defineEmits<{
  plan: [];
}>();

const details = computed(() => educationDetails(props.education).join(' · '));
const summary = computed(() => readableEducationSummary(props.education.summary));
</script>

<template>
  <article class="flex h-full gap-3 rounded-2xl border border-line bg-white p-4">
    <span class="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-tint text-brand" aria-hidden="true">
      <LayoutIcon name="building" />
    </span>
    <div class="flex min-w-0 flex-1 flex-col">
      <h3 translate="no" class="break-words text-base font-semibold text-ink">{{ education.name }}</h3>
      <p class="mt-1 break-words text-sm text-muted">
        <span translate="no">{{ education.school }}</span>
        <template v-if="details"> · {{ details }}</template>
      </p>
      <p v-if="summary" translate="no" class="mt-2 line-clamp-3 text-sm text-ink">{{ summary }}</p>

      <div class="mt-auto flex flex-wrap items-center gap-2 pt-3">
        <a
          :href="education.url"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brand px-3.5 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {{ EDUCATION_OPEN_SITE }}
          <LayoutIcon name="external" class="!size-4" />
          <span class="sr-only">({{ EDUCATION_OPENS_NEW_TAB }})</span>
        </a>
        <p v-if="isInPlan" class="inline-flex min-h-10 items-center gap-1.5 px-1 text-sm font-medium text-heading">
          <span class="flex size-4.5 items-center justify-center rounded-full bg-brand text-white" aria-hidden="true">
            <LayoutIcon name="check" class="!size-3 stroke-[3]" />
          </span>
          {{ EDUCATION_IN_PLAN }}
        </p>
        <button
          v-else
          type="button"
          :disabled="isBusy"
          class="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-tint px-3.5 text-sm font-medium text-heading hover:bg-brand/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          @click="emit('plan')"
        >
          <LayoutIcon name="plus" class="!size-4" />
          {{ hasPlan ? EDUCATION_ADD_TO_PLAN : EDUCATION_MAKE_PLAN }}
        </button>
      </div>
    </div>
  </article>
</template>
