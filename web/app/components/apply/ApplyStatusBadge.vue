<script setup lang="ts">
import type { ApplyStatus } from '~/types/apply';

// Where an application stands, as a small label (iOS ApplicationStatusBadge).
const props = defineProps<{ status: ApplyStatus }>();

const LOOKS: Record<ApplyStatus, string> = {
  concept: 'bg-chip text-heading',
  sent: 'bg-tint text-brand',
  interview: 'bg-status-pending-surface text-status-pending',
  offer: 'bg-status-verified-surface text-brand',
  rejected: 'bg-status-rejected-surface text-status-rejected',
};
const look = computed(() => LOOKS[props.status]);
</script>

<template>
  <Transition name="motion-pop" mode="out-in">
    <span
      :key="status"
      :class="look"
      style="--pop-from: 0.85"
      class="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-xs font-medium"
    >
      <span class="sr-only">{{ APPLY_STATUS_LABEL }}:</span>
      {{ APPLY_STATUS_NAMES[status] }}
    </span>
  </Transition>
</template>
