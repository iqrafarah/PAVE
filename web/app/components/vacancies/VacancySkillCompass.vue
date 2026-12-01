<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';
import type { CompassResult, CompassSkill } from '~/utils/vacancies/skillCompass';

// "Wat werkgevers vragen" (iOS SkillCompassView): over the vacancies you found, kept and applied for, what you still
// miss (the most asked first, with the one that pays off most on top) and what you can already show with evidence.
const props = defineProps<{
  compass: CompassResult;
  // The vacancies the compass looked at, to ask Ayla about a skill with one of them in mind.
  vacancies: Vacancy[];
}>();

const emit = defineEmits<{
  back: [];
  ask: [skill: string, vacancy: Vacancy];
}>();

const ids = { missing: useId(), have: useId() };
const next = computed(() => props.compass.missing[0] ?? null);
const others = computed(() => props.compass.missing.slice(1));
const isEmpty = computed(() => !props.compass.missing.length && !props.compass.have.length);
const total = computed(() => props.compass.vacancyCount);

function vacancyAsking(skill: CompassSkill) {
  return props.vacancies.find((vacancy) => vacancy.skillGap.some((link) => link.skill.trim().toLowerCase() === skill.id)) ?? null;
}

function ask(skill: CompassSkill) {
  const vacancy = vacancyAsking(skill);
  if (vacancy) emit('ask', skill.name, vacancy);
}

const share = (skill: CompassSkill) => (total.value ? skill.vacancies.length / total.value : 0);
</script>

<template>
  <article class="mx-auto flex w-full max-w-170 flex-col gap-6">
    <button
      type="button"
      class="-ml-2 inline-flex min-h-10 items-center gap-2 self-start rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('back')"
    >
      <PaveAssetIcon name="IconArrowLeft" class="size-4" />
      {{ COMPASS_BACK }}
    </button>
    <header class="-mt-2 flex flex-col gap-2">
      <h2 class="font-heading text-2xl font-semibold text-heading">{{ COMPASS_TITLE }}</h2>
      <p v-if="total" class="text-sm font-medium text-subtle">{{ compassIntro(total) }}</p>
    </header>

    <section v-if="next" class="flex flex-col gap-3 rounded-2xl border-[1.5px] border-brand/50 bg-white p-4">
      <p class="text-xs font-medium text-brand">{{ COMPASS_NEXT }}</p>
      <h3 translate="no" class="font-heading text-xl font-semibold text-heading">{{ next.name }}</h3>
      <PlanProgressBar :progress="share(next)" :label="compassCount(next.vacancies.length, total)" />
      <p class="text-xs text-subtle">{{ compassAskedIn(next.vacancies.length, total) }}</p>
      <p translate="no" class="line-clamp-2 text-xs text-subtle">{{ next.vacancies.slice(0, 3).join(' · ') }}</p>
      <VacancySkillCompassActions :skill="next" is-prominent :can-ask="Boolean(vacancyAsking(next))" @ask="ask(next)" />
    </section>

    <section v-if="others.length" :aria-labelledby="ids.missing" class="flex flex-col gap-2.5">
      <h3 :id="ids.missing" class="px-1 text-sm font-semibold text-subtle">{{ COMPASS_MISSING }}</h3>
      <ul class="divide-y divide-card-line rounded-2xl border border-card-line bg-white">
        <li v-for="skill in others" :key="skill.id" class="flex flex-col gap-2 p-3.5">
          <div class="flex items-baseline justify-between gap-3">
            <span translate="no" class="text-base font-semibold text-heading">{{ skill.name }}</span>
            <span class="shrink-0 text-xs text-subtle tabular-nums">{{ compassCount(skill.vacancies.length, total) }}</span>
          </div>
          <PlanProgressBar :progress="share(skill)" :label="compassCount(skill.vacancies.length, total)" />
          <VacancySkillCompassActions :skill="skill" :can-ask="Boolean(vacancyAsking(skill))" @ask="ask(skill)" />
        </li>
      </ul>
    </section>

    <section v-if="compass.have.length" :aria-labelledby="ids.have" class="flex flex-col gap-2.5">
      <h3 :id="ids.have" class="px-1 text-sm font-semibold text-subtle">{{ COMPASS_HAVE }}</h3>
      <ul class="divide-y divide-card-line rounded-2xl border border-card-line bg-white">
        <li v-for="skill in compass.have" :key="skill.id" class="flex items-start gap-3 p-3.5">
          <PaveAssetIcon
            :name="skill.isVerified ? 'IconCheckBadgeSolid' : 'IconCheckCircleSolid'"
            :class="skill.isVerified ? 'text-brand' : 'text-subtle'"
            class="mt-0.5 size-4.5"
          />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span translate="no" class="text-base font-semibold text-heading">{{ skill.name }}</span>
            <span class="text-xs text-subtle">
              {{ skill.evidence.length ? compassProof(skill.evidence, skill.isVerified) : COMPASS_MATCHED_ONLY }}
            </span>
          </span>
          <span class="shrink-0 text-xs text-subtle tabular-nums">{{ compassCount(skill.vacancies.length, total) }}</span>
        </li>
      </ul>
    </section>

    <VacancyEmptyState v-if="isEmpty" icon="IconMagnifyingGlassSolid" :title="COMPASS_EMPTY_TITLE" :message="COMPASS_EMPTY" class="py-8" />
  </article>
</template>
