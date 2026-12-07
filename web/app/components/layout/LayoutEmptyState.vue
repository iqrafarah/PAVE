<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';
import type { PaveIconName } from '~/utils/layout/paveIcons';

// A green icon on a soft green tile, a title and an optional message, centered. The icon is a PAVE icon
// or an iOS asset by its name (IconFolderSolid).
const props = defineProps<{
  icon: PaveIconName | PaveAssetIconName;
  title: string;
  message?: string;
}>();

const assetIcon = computed(() => (props.icon.startsWith('Icon') ? (props.icon as PaveAssetIconName) : null));
</script>

<template>
  <div class="mx-auto flex max-w-78.25 flex-col items-center text-center">
    <span class="flex size-18 items-center justify-center rounded-empty-icon bg-tint text-brand" aria-hidden="true">
      <PaveAssetIcon v-if="assetIcon" :name="assetIcon" class="size-7.5" />
      <LayoutPaveIcon v-else :name="icon as PaveIconName" class="size-7.5" />
    </span>
    <h2 class="mt-5.5 font-heading text-xl font-semibold text-heading">{{ title }}</h2>
    <p v-if="message" class="mt-2 text-sm font-medium text-subtle">{{ message }}</p>
    <slot />
  </div>
</template>
