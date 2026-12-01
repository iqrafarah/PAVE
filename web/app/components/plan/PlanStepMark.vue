<script setup lang="ts">
import type { PlanStepStatus } from '~/types/plan';

// The round mark before a step in the plan of a chat (Figma FEDDIES 1363:2683, 1363:2839, 1363:2842; iOS PlanStepMark):
// done is a full circle with a check, the step you are on a grey ring with its first quarter filled in, and a step
// still to do (or skipped) a grey ring.
defineProps<{
  status: PlanStepStatus;
}>();

const RING = 'M19 10C19 14.9706 14.9706 19 10 19C5.02944 19 1 14.9706 1 10C1 5.02944 5.02944 1 10 1';
const QUARTER =
  'M19 10C19 8.8181 18.7672 7.64778 18.3149 6.55585C17.8626 5.46392 17.1997 4.47177 16.364 3.63604C15.5282 2.80031 14.5361 2.13738 13.4442 1.68508C12.3522 1.23279 11.1819 1 10 1';
</script>

<template>
  <span v-if="status === 'done'" class="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-white" aria-hidden="true">
    <PaveAssetIcon name="IconCheck" class="size-3.5" />
  </span>
  <svg v-else width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" class="shrink-0">
    <path :d="RING" class="stroke-step-ring" stroke-width="2" />
    <path :d="QUARTER" :class="status === 'active' ? 'stroke-brand' : 'stroke-step-ring'" stroke-width="2" />
  </svg>
</template>
