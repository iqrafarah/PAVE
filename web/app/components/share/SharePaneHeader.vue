<script setup lang="ts">
// The top of the pane beside the list: its title, and on a small screen the way back to the list.
defineProps<{ title: string; subtitle?: string }>();

defineEmits<{ back: [] }>();
</script>

<template>
  <header class="flex flex-col gap-3 border-b border-card-line px-6 pb-5 pt-5 max-sm:px-4">
    <button
      type="button"
      class="-ml-2 flex h-8 items-center gap-2 self-start rounded-lg px-2 text-sm font-medium text-subtle hover:bg-surface hover:text-heading focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
      @click="$emit('back')"
    >
      <PaveAssetIcon name="IconChevronRightSolid" class="size-4 rotate-180" />
      {{ SHARE_BACK_TO_PROFILE }}
    </button>
    <div class="flex items-start gap-3">
      <slot name="icon" />
      <div class="min-w-0 flex-1">
        <h2 class="font-heading text-xl font-semibold text-heading">{{ title }}</h2>
        <p v-if="subtitle" class="mt-1 text-sm text-subtle">{{ subtitle }}</p>
        <slot />
      </div>
    </div>
  </header>
</template>
