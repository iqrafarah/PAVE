<script setup lang="ts">
import type { PaveIconName } from '~/utils/layout/paveIcons';

// A screen from the menu that has nothing in it yet (iOS MainEmptyScreen): its title at the top and an honest empty
// state in the middle, instead of made-up content.
const props = defineProps<{
  title: string;
  icon: PaveIconName;
  emptyTitle: string;
  message: string;
}>();

useHead({ title: `${props.title} - PAVE` });
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-surface">
    <LayoutPageHeader :title="title" />
    <div class="flex flex-1 items-center justify-center px-8 py-10">
      <LayoutEmptyState :icon="icon" :title="emptyTitle" :message="message" />
    </div>
  </div>
</template>
