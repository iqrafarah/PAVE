<script setup lang="ts">
// Under the list in Meldingen and Berichten while selecting (iOS NotificationSelectionBar): how many are chosen, select
// all or none, and delete them in one go. A solid strip, so the rows never shine through the buttons.
const props = defineProps<{
  count: number;
  total: number;
  hint: string;
}>();

const emit = defineEmits<{ toggleAll: []; delete: [] }>();

const isAllChosen = computed(() => props.total > 0 && props.count === props.total);
</script>

<template>
  <div role="group" :aria-label="SELECT_BAR_LABEL" class="flex shrink-0 flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm">
    <p role="status" class="text-xs font-medium text-subtle">{{ count ? SELECT_COUNT(count) : hint }}</p>
    <div class="flex gap-2">
      <button
        type="button"
        :disabled="!total"
        class="flex min-h-9 min-w-0 flex-1 items-center justify-center rounded-lg bg-tint px-2 text-sm font-medium text-brand hover:bg-drop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        @click="emit('toggleAll')"
      >
        <span class="truncate">{{ isAllChosen ? SELECT_NONE : SELECT_ALL }}</span>
      </button>
      <button
        type="button"
        :disabled="!count"
        class="flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-danger px-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        @click="emit('delete')"
      >
        <PaveAssetIcon name="IconTrash" class="size-3.5" />
        <span class="truncate">{{ SELECT_DELETE(count) }}</span>
      </button>
    </div>
  </div>
</template>
