<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// LayoutEmptyState inside a pane, under the pane's own heading.
defineProps<{ name: PaveAssetIconName; title: string; message?: string }>();
</script>

<template>
  <div class="mx-auto flex max-w-78.25 flex-col items-center text-center">
    <span class="flex size-18 items-center justify-center rounded-empty-icon bg-tint text-brand" aria-hidden="true">
      <PaveAssetIcon :name="name" class="size-7.5" />
    </span>
    <h3 class="mt-5.5 font-heading text-xl font-semibold text-heading">{{ title }}</h3>
    <p v-if="message" class="mt-2 text-sm font-medium text-subtle">{{ message }}</p>
  </div>
</template>
