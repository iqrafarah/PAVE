<script setup lang="ts">
import { ONBOARDING_MESSAGES, ONBOARDING_STARTER_QUESTIONS, ONBOARDING_STEPS } from '~/utils/ayla/aylaOnboarding';

const props = defineProps<{ step: number; wide?: boolean }>();
const emit = defineEmits<{ previous: []; next: []; skip: []; finish: [question: string] }>();
const isLast = computed(() => props.step === ONBOARDING_STEPS.length - 1);
const current = computed(() => ONBOARDING_STEPS[props.step]!);
const text = computed(() => (props.wide && current.value.wideText) || current.value.text);

// The same buttons as LayoutConfirmSheet, so the tour looks like every other PAVE window.
const quietButton =
  'min-h-10 flex-1 whitespace-nowrap rounded-field bg-field-line px-4 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const mainButton =
  'min-h-10 flex-1 whitespace-nowrap rounded-field bg-brand px-4 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <section class="rounded-2xl bg-panel p-6 text-left shadow-modal">
    <div class="flex min-h-10 items-center gap-5">
      <!-- Progress as dashes sharing the width: the steps done and this one in the theme colour, the rest grey. -->
      <ol :aria-label="`Stap ${step + 1} van ${ONBOARDING_STEPS.length}`" class="flex flex-1 gap-1">
        <li v-for="(_, index) in ONBOARDING_STEPS" :key="index" aria-hidden="true" :class="index <= step ? 'bg-brand' : 'bg-field-line'" class="h-1 flex-1 rounded-full transition-colors motion-reduce:transition-none" />
      </ol>
      <!-- On the last step every choice finishes the tour, so there is nothing left to skip. -->
      <button v-if="!isLast" type="button" class="-mr-2 min-h-10 rounded-field px-2 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="emit('skip')">
        {{ ONBOARDING_MESSAGES.skip }}
      </button>
    </div>
    <h2 id="onboarding-title" tabindex="-1" class="mt-2 font-heading text-lg font-semibold text-heading outline-none">{{ current.title }}</h2>
    <p id="onboarding-description" class="mt-2 text-sm font-medium text-subtle">{{ text }}</p>
    <!-- One quiet list, like a list in the settings: the questions are choices, not buttons that compete with Naar Ayla. -->
    <ul v-if="isLast" class="mt-5 divide-y divide-card-line overflow-hidden rounded-field border border-card-line">
      <li v-for="question in ONBOARDING_STARTER_QUESTIONS" :key="question">
        <button type="button" class="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-heading hover:bg-tint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand" @click="emit('finish', question)">
          <span class="flex-1">{{ question }}</span>
          <PaveAssetIcon name="IconChevronRightSolid" class="size-4 shrink-0 text-subtle" />
        </button>
      </li>
    </ul>
    <div class="mt-6 flex flex-wrap gap-2.5">
      <button v-if="step > 0" type="button" :class="quietButton" @click="emit('previous')">{{ ONBOARDING_MESSAGES.previous }}</button>
      <button v-if="isLast" type="button" :class="mainButton" @click="emit('finish', '')">{{ ONBOARDING_MESSAGES.finish }}</button>
      <button v-else type="button" :class="mainButton" @click="emit('next')">{{ ONBOARDING_MESSAGES.next }}</button>
    </div>
  </section>
</template>
