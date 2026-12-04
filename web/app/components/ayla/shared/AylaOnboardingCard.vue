<script setup lang="ts">
import { ONBOARDING_MESSAGES, ONBOARDING_STARTER_QUESTIONS, ONBOARDING_STEPS } from '~/utils/ayla/aylaOnboarding';

withDefaults(defineProps<{
  step: number;
  steps?: readonly { title: string; text: string }[];
  questions?: readonly string[];
  finishLabel?: string;
}>(), { steps: () => ONBOARDING_STEPS, questions: () => ONBOARDING_STARTER_QUESTIONS, finishLabel: ONBOARDING_MESSAGES.finish });
const emit = defineEmits<{ previous: []; next: []; skip: []; choose: [question: string] }>();
</script>

<template>
  <section class="rounded-xl bg-panel px-6 py-6 text-heading shadow-onboarding sm:px-12 sm:py-8">
    <div class="flex items-center justify-between gap-4">
      <p class="text-onboarding text-subtle">{{ step + 1 }}/{{ steps.length }}</p>
      <button type="button" class="min-h-11 rounded-lg px-2 text-onboarding text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="emit('skip')">{{ ONBOARDING_MESSAGES.skip }}</button>
    </div>
    <h2 id="onboarding-title" tabindex="-1" class="mt-1 text-onboarding-title font-semibold outline-none">{{ steps[step]!.title }}</h2>
    <p id="onboarding-description" class="mt-3 text-onboarding leading-relaxed text-subtle">{{ steps[step]!.text }}</p>
    <ul v-if="step === steps.length - 1 && questions.length" class="mt-5 flex flex-col gap-2">
      <li v-for="question in questions" :key="question">
        <button type="button" class="min-h-11 w-full rounded-lg border border-line bg-tint px-4 py-3 text-left text-onboarding font-medium text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" @click="emit('choose', question)">{{ question }}</button>
      </li>
    </ul>
    <div class="mt-8 flex flex-wrap items-center justify-end gap-3">
      <button v-if="step > 0" type="button" class="mr-auto min-h-11 rounded-lg px-2 text-onboarding text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="emit('previous')">
        {{ ONBOARDING_MESSAGES.previous }}
      </button>
      <button type="button" class="min-h-11 rounded-lg bg-brand px-5 py-3 text-onboarding font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" @click="emit('next')">
        {{ step === steps.length - 1 ? finishLabel : ONBOARDING_MESSAGES.next }}
      </button>
    </div>
  </section>
</template>
