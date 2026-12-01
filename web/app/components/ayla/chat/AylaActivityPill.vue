<script setup lang="ts">
import type { AylaActionStep } from '~/utils/ayla/aylaActions';

// What Ayla is doing in the app, in one line (iOS AylaActivityPill): the step she is on and how far she is, and
// "2 dingen gedaan" once she is done. It starts closed; a click opens the steps.
const props = defineProps<{
  steps: AylaActionStep[];
}>();

const isOpen = ref(false);
const listId = useId();

const failedSteps = computed(() => props.steps.filter((step) => step.state === 'failed'));
const finished = computed(() => props.steps.filter((step) => step.state === 'done' || step.state === 'failed').length);
const isBusy = computed(() => finished.value < props.steps.length);
const title = computed(() => {
  const current = props.steps.find((step) => step.state === 'running') ?? props.steps.find((step) => step.state === 'waiting');
  if (current) return current.title;
  return aylaActionsSummary(finished.value - failedSteps.value.length, failedSteps.value.length, failedSteps.value[0]?.title);
});
</script>

<template>
  <section
    class="w-full max-w-135 rounded-bubble border border-line bg-white"
    :aria-label="isBusy ? AYLA_ACTIONS_BUSY : AYLA_ACTIONS_DONE"
  >
    <ol v-if="isOpen" :id="listId" class="flex flex-col gap-2.5 px-4.5 pt-3.5 pb-1.5">
      <li v-for="step in steps" :key="step.id" class="flex items-start gap-2.5">
        <span
          class="mt-px flex size-4 shrink-0 items-center justify-center rounded-full"
          :class="{
            'bg-brand text-white': step.state === 'done',
            'bg-danger text-white': step.state === 'failed',
            'border-2 border-brand motion-safe:animate-pulse': step.state === 'running',
            'border border-step-ring': step.state === 'waiting',
          }"
          aria-hidden="true"
        >
          <LayoutIcon v-if="step.state === 'done'" name="check" class="!size-2.5 stroke-[3]" />
          <LayoutIcon v-else-if="step.state === 'failed'" name="close" class="!size-2.5 stroke-[3]" />
        </span>
        <span class="min-w-0 flex-1 break-words text-xs font-medium" :class="step.state === 'waiting' ? 'text-subtle' : 'text-heading'">
          <span translate="no">{{ step.title }}</span>
          <span class="sr-only">, {{ AYLA_ACTION_STATES[step.state] }}</span>
        </span>
      </li>
    </ol>
    <button
      type="button"
      class="flex min-h-11 w-full items-center gap-2.5 rounded-bubble px-4.5 py-2 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      :aria-expanded="isOpen"
      :aria-controls="listId"
      :title="isOpen ? AYLA_ACTIONS_HIDE : AYLA_ACTIONS_SHOW"
      @click="isOpen = !isOpen"
    >
      <AylaSlashIcon :blocks="4" class="h-4 w-2.5" :class="isBusy ? 'motion-safe:animate-pulse' : ''" />
      <span class="min-w-0 flex-1 truncate text-xs font-semibold text-heading" aria-live="polite">
        <span class="sr-only">{{ isBusy ? AYLA_ACTIONS_BUSY : AYLA_ACTIONS_DONE }}: </span>
        <span translate="no">{{ title }}</span>
      </span>
      <span v-if="isBusy && steps.length > 1" class="shrink-0 text-xs tabular-nums text-subtle">
        {{ AYLA_ACTION_PROGRESS(Math.min(finished + 1, steps.length), steps.length) }}
      </span>
      <LayoutIcon name="chevronDown" class="!size-4 text-subtle transition-transform motion-reduce:transition-none" :class="isOpen ? '' : 'rotate-180'" />
    </button>
  </section>
</template>
