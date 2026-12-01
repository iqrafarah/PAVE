<script setup lang="ts">
import type { ApplyPageIconName } from '~/utils/apply/applyIcons';

// A line icon on the page, in the current text colour.
defineProps<{ name: ApplyPageIconName; size: number }>();
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" :width="size" :height="size" aria-hidden="true">
    <path :d="APPLY_PAGE_ICONS[name]" />
  </svg>
</template>
