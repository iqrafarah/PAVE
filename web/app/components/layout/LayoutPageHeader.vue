<script setup lang="ts">
// The top of every page: the menu, the slash and the title on the left; what the page offers there on the right.
withDefaults(
  defineProps<{
    title: string;
    // Hidden on screens where the title would repeat what is right under it; it is still read out.
    showsTitle?: boolean;
  }>(),
  { showsTitle: true },
);
</script>

<template>
  <header class="flex shrink-0 items-center gap-2 px-4 pt-7.5 sm:px-13.25">
    <LayoutMenuLogo />
    <template v-if="showsTitle">
      <AylaSlashIcon class="h-7.5 w-4.5" />
      <h1 class="min-w-0 flex-1 truncate text-3xl font-semibold text-brand max-sm:text-2xl">{{ title }}</h1>
    </template>
    <template v-else>
      <h1 class="sr-only">{{ title }}</h1>
      <span class="flex-1" aria-hidden="true" />
    </template>
    <slot name="end" />
  </header>
</template>
