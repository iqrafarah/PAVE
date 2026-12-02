<script setup lang="ts">
// iOS AylaUndoBar: shown for a few seconds after deleting chats or forgetting a note. What happened, and a way back.
// `inCorner` keeps it clear of Ayla's chatbox at the bottom: at the bottom right, and at the top on a small screen.
defineProps<{
  message: string;
  inCorner?: boolean;
}>();

const emit = defineEmits<{
  undo: [];
}>();
</script>

<template>
  <div
    role="status"
    :class="inCorner ? UNDO_TOAST_CORNER : 'inset-x-4 bottom-4 mx-auto'"
    class="fixed z-50 flex min-h-13 w-[calc(100%-2rem)] max-w-md items-center gap-3 rounded-full bg-white/90 pl-4.5 pr-3 shadow-lg backdrop-blur"
  >
    <PaveAssetIcon name="IconTrash" class="size-4.5 text-brand" />
    <span class="min-w-0 flex-1 text-sm font-medium text-heading">{{ message }}</span>
    <button
      type="button"
      class="min-h-11 rounded-lg px-2 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('undo')"
    >
      {{ AYLA_UNDO }}
    </button>
  </div>
</template>
