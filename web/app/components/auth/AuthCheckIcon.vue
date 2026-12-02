<script setup lang="ts">
defineProps<{
  isChecked: boolean;
}>();
</script>

<template>
  <PaveAssetIcon v-if="isChecked" name="IconCheck" class="size-4 shrink-0 text-brand" />
  <span v-else class="flex size-4 shrink-0 items-center justify-center text-muted">
    <PaveAssetIcon name="IconRequirementBullet" class="size-1" />
  </span>
</template>
