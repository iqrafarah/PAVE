<script setup lang="ts">
import type { PasswordFieldState } from '~/utils/auth/passwordRules';

type FieldLook = 'error' | 'neutral' | PasswordFieldState;

const FIELD_LOOK_CLASS: Record<FieldLook, string> = {
  error: 'border-danger focus-visible:outline-danger',
  neutral: 'border-line focus-visible:outline-brand',
  incomplete: 'border-warning focus-visible:outline-warning',
  valid: 'border-brand focus-visible:outline-brand',
};

const props = defineProps<{
  id: string;
  label: string;
  placeholder: string;
  autocomplete: 'current-password' | 'new-password';
  error?: string;
  state?: PasswordFieldState;
  status?: string;
  hint?: string;
  /** The id of the list with requirements under the field, so a screen reader reads it with the field. */
  rulesId?: string;
  isCopyBlocked?: boolean;
  isPasteBlocked?: boolean;
}>();

const emit = defineEmits<{
  blur: [];
}>();

const password = defineModel<string>({ required: true });

const isVisible = ref(false);
const isCapsLockOn = ref(false);

const errorId = computed(() => `${props.id}-error`);
const statusId = computed(() => `${props.id}-status`);
const hintId = computed(() => `${props.id}-hint`);
const hasError = computed(() => Boolean(props.error));
const isEmpty = computed(() => password.value.length === 0);
const isValid = computed(() => props.state === 'valid');
const isStatusVisible = computed(() => Boolean(props.status) && !hasError.value && !isEmpty.value);
const inputType = computed(() => (isVisible.value ? 'text' : 'password'));
const toggleText = computed(() => (isVisible.value ? 'Verbergen' : 'Tonen'));

const describedBy = computed(() => {
  const ids: string[] = [];
  if (hasError.value) ids.push(errorId.value);
  if (isStatusVisible.value) ids.push(statusId.value);
  if (props.hint) ids.push(hintId.value);
  if (props.rulesId) ids.push(props.rulesId);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

const fieldLook = computed<FieldLook>(() => {
  if (hasError.value) return 'error';
  if (!props.state || isEmpty.value) return 'neutral';
  return props.state;
});

function updateCapsLock(event: KeyboardEvent) {
  // Browser autofill can fire key events without getModifierState.
  if (typeof event.getModifierState !== 'function') return;
  isCapsLockOn.value = event.getModifierState('CapsLock');
}

function handleBlur() {
  isCapsLockOn.value = false;
  emit('blur');
}

function blockCopy(event: Event) {
  if (props.isCopyBlocked) event.preventDefault();
}

function blockPaste(event: Event) {
  if (props.isPasteBlocked) event.preventDefault();
}
</script>

<template>
  <div>
    <label :for="id" class="block text-sm font-medium text-ink">{{ label }}</label>
    <div class="relative mt-2">
      <input
        :id="id"
        v-model="password"
        :type="inputType"
        required
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :aria-invalid="hasError"
        :aria-describedby="describedBy"
        :class="FIELD_LOOK_CLASS[fieldLook]"
        class="h-13 w-full rounded-lg border pl-3.5 pr-24 text-base text-ink placeholder:text-muted focus-visible:outline-2"
        @keydown="updateCapsLock"
        @keyup="updateCapsLock"
        @blur="handleBlur"
        @copy="blockCopy"
        @cut="blockCopy"
        @paste="blockPaste"
        @drop="blockPaste"
      />
      <button
        type="button"
        :aria-controls="id"
        :aria-label="`Wachtwoord ${toggleText.toLowerCase()}`"
        class="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center gap-2 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-brand"
        @click="isVisible = !isVisible"
      >
        <PaveAssetIcon :name="isVisible ? 'IconEyeOff' : 'IconEye'" class="size-5" />
        {{ toggleText }}
      </button>
    </div>
    <p
      v-if="hasError"
      :id="errorId"
      role="alert"
      class="mt-2 flex items-center gap-1.5 text-sm text-danger"
    >
      <PaveAssetIcon name="IconExclamationCircle" class="size-4" />
      {{ error }}
    </p>
    <div v-if="status" aria-live="polite">
      <p
        v-if="isStatusVisible"
        :id="statusId"
        class="mt-2 flex items-center gap-1.5 text-sm text-ink"
      >
        <AuthCheckIcon :is-checked="isValid" />
        {{ status }}
      </p>
    </div>
    <p v-if="hint" :id="hintId" class="mt-2 text-sm text-muted">{{ hint }}</p>
    <div aria-live="polite">
      <p
        v-if="isCapsLockOn"
        class="mt-2 inline-flex items-center gap-1.5 rounded-md bg-warning-soft px-2 py-1 text-sm font-medium text-warning"
      >
        <PaveAssetIcon name="IconArrowDown" class="size-4 rotate-180" />
        {{ CAPS_LOCK_ON_MESSAGE }}
      </p>
    </div>
  </div>
</template>
