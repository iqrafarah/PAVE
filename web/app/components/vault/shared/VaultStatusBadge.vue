<script setup lang="ts">
import type { VaultStatus } from '~/types/vault';

// Whether an item is verified, with the colours from the design (Figma "Geverifieerd", "Afgewezen"). While a request is
// open it says "Wordt geverifieerd" with a clock (iOS VaultStatusBadge). A new status takes the old one's place with a
// small spring, so you see it change.
const props = defineProps<{
  status: VaultStatus;
  isAwaiting?: boolean;
}>();

const style = computed(() => VAULT_STATUS_STYLES[props.isAwaiting ? 'awaiting' : props.status]);
const title = computed(() => (props.isAwaiting ? VAULT_STATUS_AWAITING_TITLE : VAULT_STATUS_TITLES[props.status]));
</script>

<template>
  <Transition name="motion-pop" mode="out-in">
    <span
      :key="title"
      :class="style.className"
      style="--pop-from: 0.85"
      class="inline-flex h-6 shrink-0 items-center gap-0.75 whitespace-nowrap rounded-md pl-0.75 pr-1.25 text-xs font-medium"
    >
      <VaultIcon :src="style.icon" class="size-4" />
      <span class="sr-only">Status:</span>
      {{ title }}
    </span>
  </Transition>
</template>
