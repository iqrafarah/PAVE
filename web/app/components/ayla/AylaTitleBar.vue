<script setup lang="ts">
// "/ Ayla" at the top of the chat (Figma: 30px, brand green). The slash is only a logo: the PAVE logo opens the
// sidebars (in the rail on wide screens, at the top left on small screens).
withDefaults(
  defineProps<{
    showsTitle?: boolean;
  }>(),
  { showsTitle: true },
);
</script>

<template>
  <LayoutPageHeader :title="AYLA_NAME" :shows-title="showsTitle" width="max-w-none">
    <template #end><slot name="end" /></template>
  </LayoutPageHeader>
</template>
