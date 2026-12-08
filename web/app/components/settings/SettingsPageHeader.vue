<script setup lang="ts">
// The top of a settings page: the way back to Instellingen and the title, both on the left like every page title.
defineProps<{
  title: string;
  backTo: string;
  backLabel: string;
}>();
</script>

<template>
  <header class="sticky top-0 z-10 -mx-4 bg-surface/95 px-4 pb-3 pt-6 backdrop-blur sm:-mx-13.25 sm:px-13.25">
    <div class="mx-auto flex w-full max-w-240 flex-col items-start gap-1">
      <NuxtLink
        :to="backTo"
        class="-ml-2 flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-subtle hover:bg-tint hover:text-heading focus-visible:outline-2 focus-visible:outline-brand"
      >
        <PaveAssetIcon name="IconChevronRightSolid" class="size-4 rotate-180" />
        {{ backLabel }}
      </NuxtLink>
      <h1 class="max-w-full truncate text-2xl font-semibold text-brand">{{ title }}</h1>
    </div>
  </header>
</template>
