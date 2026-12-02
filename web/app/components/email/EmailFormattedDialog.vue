<script setup lang="ts">
// "Bekijk opgemaakt" (iOS EmailFormattedSheet): the mail as it was written, with its tables, lists and pictures. It is
// shown in a sandbox without scripts, forms or links that open in this page, so a mail can never act inside PAVE.
const props = defineProps<{ title: string; html: string | null }>();
const isOpen = defineModel<boolean>('open', { required: true });

// Links open in a new tab; nothing else of the page can reach PAVE.
const document = computed(() => `<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{font-family:system-ui,sans-serif;margin:16px;color:#1f1f1f;word-wrap:break-word}img{max-width:100%;height:auto}table{max-width:100%}</style>${props.html ?? ''}`);
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="title" width="wide">
    <iframe
      v-if="html"
      :srcdoc="document"
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      referrerpolicy="no-referrer"
      :title="title"
      class="h-[70vh] w-full rounded-xl border border-card-line bg-white"
    />
  </VaultSheet>
</template>
