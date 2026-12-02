<script setup lang="ts">
// A label above a line or a block of text, with what is wrong or a note under it.
const props = defineProps<{
  label: string;
  placeholder?: string;
  problem?: string | null;
  note?: string;
  // A block of text of this many lines instead of one line.
  rows?: number;
  type?: 'text' | 'email' | 'tel' | 'url';
  autocomplete?: string;
  maxlength?: number;
  isRequired?: boolean;
}>();

const text = defineModel<string>({ required: true });
const emit = defineEmits<{ blur: [] }>();
const id = useId();
const describedBy = computed(() => [props.problem ? `${id}-problem` : '', props.note ? `${id}-note` : ''].filter(Boolean).join(' ') || undefined);
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <label :for="id" class="text-sm font-semibold text-heading">
      {{ label }}
      <template v-if="isRequired"><span class="text-brand" aria-hidden="true">*</span><span class="sr-only">({{ VAULT_REQUIRED }})</span></template>
    </label>
    <textarea
      v-if="rows"
      :id="id"
      v-model="text"
      :rows="rows"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :aria-invalid="Boolean(problem)"
      :aria-describedby="describedBy"
      :class="APPLY_FIELD"
      class="resize-y py-2.5 leading-relaxed"
      @blur="emit('blur')"
    />
    <input
      v-else
      :id="id"
      v-model="text"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :maxlength="maxlength"
      :aria-invalid="Boolean(problem)"
      :aria-describedby="describedBy"
      :class="APPLY_FIELD"
      class="h-11"
      @blur="emit('blur')"
    />
    <p v-if="problem" :id="`${id}-problem`" class="text-xs text-danger">{{ problem }}</p>
    <p v-if="note" :id="`${id}-note`" class="text-xs text-subtle">{{ note }}</p>
  </div>
</template>
