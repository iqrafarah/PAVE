<script setup lang="ts">
// A window over the vault in the style of "Kluis aanvullen": a white card with a large title, ✕ at the top right and
// the buttons at the bottom. Only ✕ (and Escape, for the keyboard) closes it: a click next to it does not, because
// selecting text and letting go outside the card counts as such a click.
withDefaults(
  defineProps<{
    title: string;
    width?: 'narrow' | 'wide';
    // The window shows the title itself (like the PIN window, under its lock); it stays the name of the window.
    hidesTitle?: boolean;
  }>(),
  { width: 'wide' },
);

const isOpen = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{
  close: [];
}>();

const dialogRef = useTemplateRef<HTMLDialogElement>('dialog');
const titleId = useId();
// What is in the window stays while it closes (main.css: --duration-fast), so it does not go empty on its way out.
const CLOSING_MS = 200;
const isRendered = ref(isOpen.value);
let closingTimer: ReturnType<typeof setTimeout> | undefined;

watch(
  isOpen,
  (open) => {
    if (!import.meta.client) return;
    clearTimeout(closingTimer);
    if (open) isRendered.value = true;
    else closingTimer = setTimeout(() => (isRendered.value = false), CLOSING_MS);
    if (open && !dialogRef.value?.open) dialogRef.value?.showModal();
    if (!open && dialogRef.value?.open) dialogRef.value.close();
  },
  { flush: 'post' },
);

// A window that is already open when its page comes on screen (evidence opened from another page) shows at once.
onMounted(() => {
  if (isOpen.value && !dialogRef.value?.open) dialogRef.value?.showModal();
});

onBeforeUnmount(() => clearTimeout(closingTimer));

function requestClose() {
  isOpen.value = false;
  emit('close');
}

function handleCancel(event: Event) {
  event.preventDefault();
  requestClose();
}

</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    :class="width === 'narrow' ? 'max-w-120' : 'max-w-154'"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-modal bg-white p-0 text-heading shadow-modal backdrop:bg-backdrop"
    @cancel="handleCancel"
  >
    <div v-if="isOpen || isRendered" class="flex max-h-[calc(100dvh-2rem)] flex-col">
      <div class="flex items-start justify-between gap-4 px-9 pt-8 max-sm:px-5">
        <h2 :id="titleId" :class="hidesTitle ? 'sr-only' : 'min-w-0'" class="font-heading text-2xl font-semibold text-heading">
          {{ title }}
        </h2>
        <span v-if="hidesTitle" aria-hidden="true" />
        <button
          type="button"
          :aria-label="VAULT_ADD_CLOSE"
          :title="VAULT_ADD_CLOSE"
          class="-mr-2 flex size-9 shrink-0 items-center justify-center rounded-field hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
          @click="requestClose"
        >
          <PaveAssetIcon name="IconXMark" class="size-6 text-brand" />
        </button>
      </div>
      <div tabindex="-1" autofocus class="min-h-0 flex-1 overflow-y-auto px-9 pb-1 pt-6 focus:outline-none max-sm:px-5">
        <slot />
      </div>
      <div v-if="$slots.footer" class="flex flex-wrap justify-end gap-2.5 px-9 pb-8 pt-6 max-sm:px-5">
        <slot name="footer" />
      </div>
    </div>
  </dialog>
</template>
