<script setup lang="ts">
defineProps<{
  title: string;
}>();
</script>

<template>
  <div class="mt-6 flex gap-3 rounded-xl bg-tint p-4 text-sm text-ink">
    <PaveAssetIcon name="IconInformationCircle" class="size-5" />
    <div>
      <p class="font-semibold text-brand">{{ title }}</p>
      <p class="mt-1"><slot /></p>
    </div>
  </div>
</template>
