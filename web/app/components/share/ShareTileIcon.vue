<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// iOS ShareRowIcon: an icon on a soft tile of the accent colour; grey once what it stands for has ended.
defineProps<{ name: PaveAssetIconName; isMuted?: boolean }>();
</script>

<template>
  <span
    :class="isMuted ? 'bg-surface text-subtle' : 'bg-tint text-brand'"
    class="flex size-9 shrink-0 items-center justify-center rounded-xl"
    aria-hidden="true"
  >
    <PaveAssetIcon :name="name" class="size-4.5" />
  </span>
</template>
