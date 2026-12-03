<script setup lang="ts">
// Berichten while the mailbox loads, as the vault does: grey shapes where the search, the conversations and the open
// conversation will appear, with a soft pulse, instead of a bare "Laden…".
const rows = [
  { name: 'w-28', line: 'w-48' },
  { name: 'w-36', line: 'w-40' },
  { name: 'w-24', line: 'w-52' },
  { name: 'w-32', line: 'w-36' },
  { name: 'w-28', line: 'w-44' },
  { name: 'w-20', line: 'w-40' },
];
const bubbles = [
  { side: 'self-start', size: 'h-14 w-64' },
  { side: 'self-end', size: 'h-10 w-48' },
  { side: 'self-start', size: 'h-20 w-72' },
  { side: 'self-end', size: 'h-10 w-40' },
];
</script>

<template>
  <div class="flex min-h-0 flex-1 gap-5 motion-safe:animate-pulse" role="status">
    <span class="sr-only">{{ EMAIL_LOADING }}</span>

    <div class="flex w-full min-w-0 flex-col gap-3 lg:w-96 lg:shrink-0" aria-hidden="true">
      <span class="h-10 shrink-0 rounded-full bg-white shadow-sm" />
      <ul class="overflow-hidden rounded-2xl bg-white shadow-sm">
        <li v-for="(row, index) in rows" :key="index" class="flex items-start gap-3 pl-5">
          <span class="mt-3 size-11 shrink-0 rounded-full bg-tile" />
          <span class="flex min-w-0 flex-1 flex-col gap-2 border-b border-card-line py-4 pr-4" :class="index === rows.length - 1 ? 'border-b-0' : ''">
            <span class="flex items-center justify-between gap-3">
              <span :class="row.name" class="h-3.5 max-w-full rounded-full bg-tile" />
              <span class="h-2.5 w-10 shrink-0 rounded-full bg-tile" />
            </span>
            <span :class="row.line" class="h-3 max-w-full rounded-full bg-tile" />
          </span>
        </li>
      </ul>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm max-lg:hidden" aria-hidden="true">
      <span class="flex items-center gap-3 border-b border-card-line pb-4">
        <span class="size-10 shrink-0 rounded-full bg-tile" />
        <span class="h-4 w-40 rounded-full bg-tile" />
      </span>
      <span v-for="(bubble, index) in bubbles" :key="index" :class="[bubble.side, bubble.size]" class="max-w-full rounded-2xl bg-tile" />
    </div>
  </div>
</template>
