<script setup lang="ts">
import type { VaultDateMode, VaultDateWrongPart } from '~/utils/vault/vaultDateText';

// A date you can just type (dd-mm-jjjj or mm-jjjj, the dashes come by themselves) or pick in the calendar of the
// browser. The browser's own date and month fields make you type piece by piece, and Firefox and Safari have no month
// field at all. The value is `YYYY-MM-DD` or `YYYY-MM` once the date is whole; until then it is what you typed, so
// the form can say it is not finished instead of saving an empty date.
defineOptions({ inheritAttrs: false });

const props = defineProps<{
  id: string;
  mode: VaultDateMode;
  min?: string;
  max?: string;
  // Classes for the box around the field and the calendar button.
  rootClass?: string;
}>();

const emit = defineEmits<{
  // What is wrong with what you typed, or '' when nothing is.
  problem: [message: string];
}>();

const value = defineModel<string>({ required: true });

const text = ref(toVaultDateText(value.value, props.mode));
const hasLeft = ref(false);
const canPick = ref(false);
const picker = ref<HTMLInputElement | null>(null);

const WRONG_PART_MESSAGES: Record<VaultDateWrongPart, string> = {
  day: VAULT_PROBLEM_DAY_DOES_NOT_EXIST,
  month: VAULT_PROBLEM_MONTH_DOES_NOT_EXIST,
  year: VAULT_PROBLEM_YEAR_OUT_OF_RANGE,
  several: VAULT_PROBLEM_DATE_WRONG,
};

const parsed = computed(() => parseVaultDateText(text.value, props.mode));
const placeholder = computed(() =>
  props.mode === 'day' ? VAULT_DATE_PLACEHOLDER_DAY : VAULT_DATE_PLACEHOLDER_MONTH,
);
const problem = computed(() => {
  const { status, wrongPart } = parsed.value;
  if (status === 'invalid') return WRONG_PART_MESSAGES[wrongPart ?? 'day'];
  // Not finished yet only counts once you leave the field, so it does not shout while you type.
  if (status === 'incomplete' && hasLeft.value) {
    return props.mode === 'day' ? VAULT_PROBLEM_DAY_INCOMPLETE : VAULT_PROBLEM_MONTH_INCOMPLETE;
  }
  return '';
});
// The calendar only takes a whole date in the browser's own format.
const pickerValue = computed(() => (parsed.value.status === 'valid' ? parsed.value.value : ''));

watch(problem, (message) => emit('problem', message), { immediate: true });
// Switching between Van – tot and Eén datum removes this field; its message goes with it.
onBeforeUnmount(() => emit('problem', ''));

// A date set from outside (Ayla, a saved item) shows as you would type it.
watch(value, (next) => {
  if (next !== parsed.value.value) text.value = toVaultDateText(next, props.mode);
});

onMounted(() => {
  // Firefox and Safari turn <input type="month"> into a plain text field; then there is no calendar to open.
  const probe = document.createElement('input');
  probe.setAttribute('type', props.mode === 'day' ? 'date' : 'month');
  canPick.value = probe.type !== 'text';
});

function setText(next: string) {
  text.value = next;
  value.value = parseVaultDateText(next, props.mode).value;
}

function handleInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const isAtEnd = input.selectionStart === input.value.length;
  const isDeleting = event instanceof InputEvent && event.inputType.startsWith('delete');
  hasLeft.value = false;
  // Typing in the middle is left alone, so the cursor does not jump; it is tidied when you leave the field.
  const next = isAtEnd ? formatTypedVaultDate(input.value, props.mode, isDeleting) : input.value;
  input.value = next;
  setText(next);
}

function handleBlur() {
  hasLeft.value = true;
  if (parsed.value.status === 'valid') text.value = toVaultDateText(parsed.value.value, props.mode);
}

function openPicker() {
  const input = picker.value;
  if (!input) return;
  try {
    input.showPicker();
  } catch {
    input.focus();
  }
}

function handlePicked(event: Event) {
  const picked = (event.target as HTMLInputElement).value;
  hasLeft.value = true;
  setText(toVaultDateText(picked, props.mode));
}
</script>

<template>
  <div class="relative flex min-w-0 items-center" :class="rootClass">
    <input
      :id="id"
      v-bind="$attrs"
      :value="text"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :placeholder="placeholder"
      :maxlength="mode === 'day' ? 10 : 7"
      :aria-invalid="Boolean(problem) || $attrs['aria-invalid'] === true || $attrs['aria-invalid'] === 'true'"
      @input="handleInput"
      @blur="handleBlur"
    />
    <template v-if="canPick">
      <button
        type="button"
        :aria-label="VAULT_DATE_PICK"
        :title="VAULT_DATE_PICK"
        class="absolute right-1.5 flex size-7 items-center justify-center rounded text-subtle hover:text-heading focus-visible:outline-2 focus-visible:outline-brand"
        @click="openPicker"
      >
        <PaveAssetIcon name="IconCalendar" class="size-4" />
      </button>
      <!-- The browser's calendar, opened by the button; it sits under the field so the calendar opens there. -->
      <input
        ref="picker"
        :type="mode === 'day' ? 'date' : 'month'"
        :value="pickerValue"
        :min="min || undefined"
        :max="max || undefined"
        tabindex="-1"
        aria-hidden="true"
        class="pointer-events-none absolute bottom-0 left-0 h-px w-full opacity-0"
        @change="handlePicked"
      />
    </template>
  </div>
</template>
