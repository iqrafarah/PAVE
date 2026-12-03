<script setup lang="ts">
import { NuxtLink } from '#components';
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

defineProps<{
  to?: string;
  title: string;
  icon: PaveAssetIconName;
  value?: string;
  // The value is a name that stays as it is in every language, such as "English".
  isValueName?: boolean;
  disabled?: boolean;
}>();
</script>

<template>
  <component
    :is="to ? NuxtLink : 'button'"
    :to="to"
    :type="to ? undefined : 'button'"
    :disabled="disabled"
    class="flex min-h-14 w-full items-center gap-3.5 px-3.5 py-2 text-left hover:bg-tint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
  >
    <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
      <PaveAssetIcon :name="icon" class="size-4.25" />
    </span>
    <span class="min-w-0 flex-1 text-base font-semibold text-heading">{{ title }}</span>
    <span v-if="value" :translate="isValueName ? 'no' : undefined" class="max-w-32 truncate text-sm font-medium text-subtle">{{ value }}</span>
    <PaveAssetIcon name="IconChevronRightSolid" class="size-5 text-brand" />
  </component>
</template>
