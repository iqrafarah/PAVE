<script setup lang="ts">
// The bar on top of "Wat Ayla over je weet" and its folders, like the iPhone's navigation bar: back on the left,
// the title in the middle, + on the right.
defineProps<{
  title: string;
  backLabel: string;
  backTo: string | { query: Record<string, never> };
  addLabel?: string;
}>();

const emit = defineEmits<{
  add: [];
}>();
</script>

<template>
  <header class="mx-auto flex min-h-16 w-full max-w-168 items-center gap-2 px-4 py-2">
    <div class="flex min-w-0 flex-1 basis-0">
      <NuxtLink
        :to="backTo"
        class="-ml-2 flex min-h-11 min-w-11 items-center gap-1 rounded-lg px-1 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      >
        <PaveAssetIcon name="IconChevronRight" class="size-5 rotate-180" />
        <span class="hidden truncate sm:inline">{{ backLabel }}</span>
      </NuxtLink>
    </div>
    <h1 class="truncate text-center text-base font-semibold text-heading">{{ title }}</h1>
    <div class="flex flex-1 basis-0 justify-end">
      <button
        v-if="addLabel"
        type="button"
        :aria-label="addLabel"
        class="flex size-11 items-center justify-center rounded-full text-heading hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
        @click="emit('add')"
      >
        <PaveAssetIcon name="IconPlus" class="size-4.25" />
      </button>
    </div>
  </header>
</template>
