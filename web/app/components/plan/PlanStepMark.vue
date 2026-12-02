<script setup lang="ts">
import type { PlanStepStatus } from '~/types/plan';

// The round mark before a step in the plan of a chat (Figma FEDDIES 1363:2683, 1363:2839, 1363:2842; iOS PlanStepMark):
// done is a full circle with a check, the step you are on a grey ring with its first quarter filled in, and a step
// still to do (or skipped) a grey ring. As on iOS the full circle springs out of the ring when a step is done, and the
// quarter fades in on the step that is next.
defineProps<{
  status: PlanStepStatus;
}>();

const RING = 'M19 10C19 14.9706 14.9706 19 10 19C5.02944 19 1 14.9706 1 10C1 5.02944 5.02944 1 10 1';
const QUARTER =
  'M19 10C19 8.8181 18.7672 7.64778 18.3149 6.55585C17.8626 5.46392 17.1997 4.47177 16.364 3.63604C15.5282 2.80031 14.5361 2.13738 13.4442 1.68508C12.3522 1.23279 11.1819 1 10 1';
</script>

<template>
  <span class="grid size-5 shrink-0 *:col-start-1 *:row-start-1" aria-hidden="true">
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path :d="RING" class="stroke-step-ring" stroke-width="2" />
      <path :d="QUARTER" class="stroke-step-ring" stroke-width="2" />
      <path
        :d="QUARTER"
        :class="status === 'active' ? 'opacity-100' : 'opacity-0'"
        class="motion-keeps-fade stroke-brand transition-opacity duration-(--duration-base)"
        stroke-width="2"
      />
    </svg>
    <Transition name="motion-pop">
      <span v-if="status === 'done'" class="flex size-5 items-center justify-center rounded-full bg-brand text-white">
        <PaveAssetIcon name="IconCheck" class="size-3.5" />
      </span>
    </Transition>
  </span>
</template>
