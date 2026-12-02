<script setup lang="ts">
// While Ayla makes the plan of a chat: the shape of its steps with a soft pulse, in the place where they will be, so
// the steps come in where the empty ones were instead of somewhere else.
const ROWS = [
  { title: 'w-28', summary: 'w-36' },
  { title: 'w-32', summary: 'w-24' },
  { title: 'w-24', summary: 'w-32' },
];
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col font-step" role="status">
    <p class="flex items-center gap-3.5 pb-4 text-sm font-semibold text-subtle">
      <span class="flex size-5 shrink-0 items-center justify-center" aria-hidden="true">
        <AylaSlashIcon :blocks="4" class="h-4 w-2.5 motion-safe:animate-pulse" />
      </span>
      {{ PLAN_MAKING }}
    </p>
    <ol class="flex flex-col" aria-hidden="true">
      <li
        v-for="(row, index) in ROWS"
        :key="index"
        :style="{ animationDelay: `${index * 150}ms` }"
        class="relative flex gap-3.5 pb-5.5 motion-safe:animate-pulse"
      >
        <span v-if="index < ROWS.length - 1" class="absolute bottom-1 left-2.5 top-6.5 w-px bg-rail-line" />
        <span class="mt-0.5 size-5 shrink-0 rounded-full border-2 border-step-ring" />
        <span class="flex flex-col gap-2 pt-0.5">
          <span :class="row.title" class="h-3.5 rounded bg-tile" />
          <span :class="row.summary" class="h-2.5 rounded bg-tile" />
        </span>
      </li>
    </ol>
  </div>
</template>
