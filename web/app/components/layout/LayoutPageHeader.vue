<script setup lang="ts">
// The top of every page: the menu, the slash and the title on the left; what the page offers there on the right.
withDefaults(
  defineProps<{
    title: string;
    // Hidden on screens where the title would repeat what is right under it; it is still read out.
    showsTitle?: boolean;
    // As wide as the content under it, so the title starts where the content starts, also with the sidebar closed
    // and the content in the middle of a wide screen.
    width?: string;
  }>(),
  { showsTitle: true, width: 'max-w-240' },
);
</script>

<template>
  <header class="shrink-0 px-4 pt-7.5 sm:px-13.25">
    <div :class="width" class="mx-auto flex w-full items-center gap-2">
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
    </div>
  </header>
</template>
