<script setup lang="ts">
import type { Vacancy, VacancyTask } from '~/types/ayla';

// One vacancy (iOS VacancyDetail). First what you want to know (does it fit, what do you miss, each with the line it
// comes from), then the piece of its text PAVE has, the company, and last the way to the whole vacancy at the
// employer. On the web it opens in the middle of the page, where the cards were.
const props = defineProps<{
  vacancy: Vacancy;
  tint?: string;
  backLabel?: string;
  showsCompare?: boolean;
  isChosen?: boolean;
  canChoose?: boolean;
}>();

const emit = defineEmits<{
  back: [];
  ask: [];
  askGap: [skill: string];
  task: [task: Exclude<VacancyTask, 'compare'>];
  toggleCompare: [];
}>();

const ids = { fits: useId(), missing: useId(), text: useId() };
const hasFit = computed(() => props.vacancy.matches.length > 0 || props.vacancy.skillGap.length > 0);
const notes = computed(() =>
  [vacancySource(props.vacancy.source), hasFit.value ? VACANCY_MATCH_NOTE : vacancyTextNote(props.vacancy.source)].filter(
    (part): part is string => Boolean(part),
  ),
);
</script>

<template>
  <article class="mx-auto flex w-full max-w-150 flex-col gap-7">
    <button
      type="button"
      class="-ml-2 inline-flex min-h-10 items-center gap-2 self-start rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('back')"
    >
      <PaveAssetIcon name="IconArrowLeft" class="size-4" />
      {{ backLabel ?? VACANCY_BACK }}
    </button>

    <div class="-mt-3 flex flex-col gap-2">
      <header
        class="relative isolate flex flex-col gap-3.5 rounded-2xl border border-card-line bg-white p-4 pr-12"
      >
        <span
          :class="tint ?? VACANCY_TINTS[0]"
          class="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full max-w-80 rounded-2xl bg-linear-to-br to-transparent to-45% opacity-75"
          aria-hidden="true"
        />
        <VacancyHeader :vacancy="vacancy" is-detail />
        <VacancyAskButton class="self-start" @ask="emit('ask')" />
        <VacancySaveButton :vacancy="vacancy" class="absolute right-2 top-2" />
      </header>
      <VacancyActions
        :shows-compare="showsCompare"
        :is-chosen="isChosen"
        :can-choose="canChoose"
        @task="emit('task', $event)"
        @toggle-compare="emit('toggleCompare')"
      />
      <slot name="actions" />
      <PlanVacancyLink :vacancy="vacancy" />
    </div>

    <section v-if="vacancy.matches.length" :aria-labelledby="ids.fits" class="flex flex-col gap-2.5">
      <h3 :id="ids.fits" class="text-sm font-semibold text-heading">{{ VACANCY_FITS }}</h3>
      <VacancyFitGroup :links="vacancy.matches" :is-gap="false" />
    </section>
    <section v-if="vacancy.skillGap.length" :aria-labelledby="ids.missing" class="flex flex-col gap-2.5">
      <h3 :id="ids.missing" class="text-sm font-semibold text-heading">{{ VACANCY_MISSING }}</h3>
      <VacancyFitGroup :links="vacancy.skillGap" is-gap can-ask @ask="emit('askGap', $event)" />
    </section>
    <p v-if="!hasFit" class="text-sm font-medium text-subtle">{{ VACANCY_NO_MATCH }}</p>

    <section v-if="vacancy.summary" :aria-labelledby="ids.text" class="flex flex-col gap-2.5">
      <h3 :id="ids.text" class="text-sm font-semibold text-heading">{{ VACANCY_FROM_TEXT }}</h3>
      <!-- A quote, not a box: a line of the theme colour beside the employer's own words. -->
      <blockquote translate="no" class="border-l-3 border-brand/45 pl-3.5 text-sm text-ink">{{ vacancy.summary }}</blockquote>
    </section>

    <VacancyEmployerAbout :key="vacancy.id" :vacancy="vacancy" />

    <footer class="flex flex-col items-center gap-3">
      <a
        v-if="vacancy.url"
        :href="vacancy.url"
        target="_blank"
        rel="noopener noreferrer"
        class="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-base font-semibold text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {{ VACANCY_OPEN }}
        <PaveAssetIcon name="IconArrowRight" class="size-3.75" />
        <span class="sr-only">{{ VACANCY_OPENS_OUTSIDE }}</span>
      </a>
      <p class="text-center text-xs text-subtle">
        <template v-for="(part, index) in notes" :key="part">{{ index ? ' ' : '' }}<span>{{ part }}</span>{{ index < notes.length - 1 ? '.' : '' }}</template>
      </p>
    </footer>
  </article>
</template>
