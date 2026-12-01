<script setup lang="ts">
// The logo of the company of a vacancy when the vacancy came with one, otherwise an icon: never a letter.
const props = defineProps<{ logoUrl?: string; size: number }>();

const hasFailed = ref(false);
watch(() => props.logoUrl, () => (hasFailed.value = false));
const box = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }));
</script>

<template>
  <span class="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-card-border bg-tint text-brand" :style="box" aria-hidden="true">
    <img v-if="logoUrl && !hasFailed" :src="logoUrl" alt="" class="size-full bg-white object-contain" loading="lazy" referrerpolicy="no-referrer" @error="hasFailed = true" />
    <PaveAssetIcon v-else name="IconBuilding" class="size-2/5" />
  </span>
</template>
