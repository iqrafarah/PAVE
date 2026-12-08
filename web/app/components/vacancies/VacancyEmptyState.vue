<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// The empty state of a vacancy list (iOS PaveEmptyState), as LayoutEmptyState but with an icon of the iOS app by its
// asset name. An icon drawn edge to edge gets a smaller `iconClass`, so it looks as big as the others.
defineProps<{
  icon: PaveAssetIconName;
  iconClass?: string;
  title: string;
  message?: string;
}>();
</script>

<template>
  <div class="mx-auto flex max-w-78.25 flex-col items-center text-center">
    <span class="flex size-18 items-center justify-center rounded-empty-icon bg-tint text-brand" aria-hidden="true">
      <PaveAssetIcon :name="icon" :class="iconClass ?? 'size-7.5'" />
    </span>
    <h2 class="mt-5.5 font-heading text-xl font-semibold text-heading">{{ title }}</h2>
    <p v-if="message" class="mt-2 text-sm font-medium text-subtle">{{ message }}</p>
    <slot />
  </div>
</template>
