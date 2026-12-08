<script setup lang="ts">
defineProps<{
  isChecked: boolean;
  /** Shows a red cross instead of a bullet, for a requirement that is still missing once you type. */
  isMissing?: boolean;
}>();
</script>

<template>
  <PaveAssetIcon v-if="isChecked" name="IconCheck" class="size-4 shrink-0 text-brand" />
  <PaveAssetIcon v-else-if="isMissing" name="IconXMark" class="size-4 shrink-0 text-danger" />
  <span v-else class="flex size-4 shrink-0 items-center justify-center text-muted">
    <PaveAssetIcon name="IconRequirementBullet" class="size-1" />
  </span>
</template>
