<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <div class="flex max-h-40 gap-2 overflow-y-auto rounded-bubble bg-tint px-4.5 py-3">
    <AylaSlashIcon :blocks="4" class="mt-0.5 h-4 w-2.5" />
    <p class="min-w-0 flex-1 whitespace-pre-wrap break-words text-xs font-semibold text-brand">
      <span class="sr-only">{{ AYLA_NAME }}:</span>
      <span translate="no">{{ text }}</span>
    </p>
  </div>
</template>
