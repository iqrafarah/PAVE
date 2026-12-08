<script setup lang="ts">
// A folder in its colour with its icon on it, as shown in lists.
withDefaults(
  defineProps<{
    icon: string;
    color: string;
    iconColor?: string;
  }>(),
  { iconColor: 'white' },
);
</script>

<template>
  <span class="relative h-7.5 w-9 shrink-0" aria-hidden="true">
    <VaultIcon src="/images/vault/folder-shape.svg" class="size-full" :style="{ color }" />
    <VaultIcon
      :src="icon"
      class="absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-[38%]"
      :style="{ color: iconColor }"
    />
  </span>
</template>
