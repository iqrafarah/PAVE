<script setup lang="ts">
// A search field: the magnifier, what you type and a quiet round button to clear it (instead of the blue cross the
// browser draws itself). Escape clears first and only then lets go, so one press never loses more than it should.
defineProps<{
  placeholder: string;
  label: string;
}>();

const emit = defineEmits<{
  escape: [];
}>();

const model = defineModel<string>({ required: true });
const inputRef = useTemplateRef<HTMLInputElement>('input');
const id = useId();

function clear() {
  model.value = '';
  inputRef.value?.focus();
}

function handleEscape() {
  if (model.value) model.value = '';
  else emit('escape');
}

defineExpose({ focus: () => inputRef.value?.focus() });
</script>

<template>
  <div class="flex h-10 items-center gap-2.5 rounded-field border border-field-line bg-white pl-3 pr-1.5 focus-within:border-subtle">
    <PaveAssetIcon name="IconSearch" class="size-4 shrink-0 text-brand" />
    <label :for="id" class="sr-only">{{ label }}</label>
    <input
      :id="id"
      ref="input"
      v-model="model"
      type="search"
      autocomplete="off"
      :placeholder="placeholder"
      class="min-w-0 flex-1 appearance-none bg-transparent text-sm font-medium text-heading placeholder:text-subtle/50 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none"
      @keydown.esc.stop="handleEscape"
    />
    <button
      v-if="model"
      type="button"
      class="flex size-6 shrink-0 items-center justify-center rounded-full bg-tint text-subtle hover:bg-brand-soft hover:text-heading focus-visible:outline-2 focus-visible:outline-brand"
      @click="clear"
    >
      <PaveAssetIcon name="IconPlus" class="size-2.75 rotate-45" />
      <span class="sr-only">{{ SEARCH_CLEAR }}</span>
    </button>
  </div>
</template>
