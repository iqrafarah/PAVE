<script setup lang="ts">
// iOS ShareRowIcon: an icon on a soft tile of the accent colour; grey once what it stands for has ended.
defineProps<{ src: string; isMuted?: boolean }>();
</script>

<template>
  <span
    :class="isMuted ? 'bg-surface text-subtle' : 'bg-tint text-brand'"
    class="flex size-9 shrink-0 items-center justify-center rounded-xl"
    aria-hidden="true"
  >
    <VaultIcon :src="src" class="size-4.5" />
  </span>
</template>
