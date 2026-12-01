<script setup lang="ts">
// iOS SharePanel: a titled group of rows on one card.
defineProps<{ title?: string }>();

const titleId = useId();
</script>

<template>
  <section :aria-labelledby="title ? titleId : undefined" class="flex flex-col gap-2">
    <h3 v-if="title" :id="titleId" class="px-1 text-sm font-semibold text-subtle">{{ title }}</h3>
    <div class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
      <slot />
    </div>
  </section>
</template>
