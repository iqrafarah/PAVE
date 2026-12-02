<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

defineProps<{
  to: string;
  title: string;
  icon: PaveAssetIconName;
  value?: string;
  // The value is a name that stays as it is in every language, such as "English".
  isValueName?: boolean;
}>();
</script>

<template>
  <NuxtLink :to="to" class="flex min-h-14 items-center gap-3.5 px-3.5 py-2 hover:bg-tint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
    <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
      <PaveAssetIcon :name="icon" class="size-4.25" />
    </span>
    <span class="min-w-0 flex-1 text-base font-semibold text-heading">{{ title }}</span>
    <span v-if="value" :translate="isValueName ? 'no' : undefined" class="max-w-32 truncate text-sm font-medium text-subtle">{{ value }}</span>
    <PaveAssetIcon name="IconChevronRightSolid" class="size-5 text-brand" />
  </NuxtLink>
</template>
