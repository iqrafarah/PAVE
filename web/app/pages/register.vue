<script setup lang="ts">
import type { PasswordFieldState } from '~/utils/auth/passwordRules';

definePageMeta({ layout: 'auth' });

const email = ref('');
const firstName = ref('');
const lastName = ref('');
const password = ref('');
const confirmation = ref('');
const hasLeftConfirmation = ref(false);
const hasTriedSubmit = ref(false);
const emailError = ref('');
const firstNameError = ref('');
const lastNameError = ref('');
const passwordError = ref('');
const confirmationError = ref('');

const rules = computed(() => getPasswordRules(password.value));
const isPasswordStrong = computed(() => rules.value.every((rule) => rule.isMet));
const doPasswordsMatch = computed(() => password.value === confirmation.value);
const passwordState = computed<PasswordFieldState>(() => (isPasswordStrong.value ? 'valid' : 'incomplete'));
const confirmationState = computed<PasswordFieldState>(() => (doPasswordsMatch.value ? 'valid' : 'incomplete'));
const confirmationStatus = computed(() => {
  if (doPasswordsMatch.value) return PASSWORDS_MATCH_MESSAGE;
  const areBothFilled = Boolean(password.value && confirmation.value);
  if (hasLeftConfirmation.value && areBothFilled) return PASSWORDS_NOT_EQUAL_MESSAGE;
  return '';
});

const { signUp, verifySignUpCode, resendVerificationEmail } = useAuth();
const { getMfaStatus } = useMfa();
const code = ref('');
const codeError = ref('');
const resendMessage = ref('');
const isVerifying = ref(false);
const errorMessage = ref('');
const isSaving = ref(false);
const isDone = ref(false);

// Coming from the login screen with an account whose e-mail code was never typed: straight to typing it.
const codeEmail = useSignUpCodeEmail();
if (codeEmail.value) {
  email.value = codeEmail.value;
  isDone.value = true;
  codeEmail.value = null;
}

// Every field gets its own message, and the first one that is not right yet gets the focus.
function validate() {
  hasTriedSubmit.value = true;
  emailError.value = email.value.trim() ? '' : EMAIL_MISSING_MESSAGE;
  firstNameError.value = firstName.value.trim() ? '' : FIRST_NAME_MISSING_MESSAGE;
  lastNameError.value = lastName.value.trim() ? '' : LAST_NAME_MISSING_MESSAGE;
  passwordError.value = isPasswordStrong.value ? '' : PASSWORD_RULES_MISSING_MESSAGE;
  confirmationError.value = doPasswordsMatch.value ? '' : PASSWORDS_DIFFER_MESSAGE;

  const fields = [
    { id: 'email', error: emailError.value },
    { id: 'first-name', error: firstNameError.value },
    { id: 'last-name', error: lastNameError.value },
    { id: 'new-password', error: passwordError.value },
    { id: 'confirm-password', error: confirmationError.value },
  ];
  const firstInvalid = fields.find((field) => field.error);
  if (firstInvalid) document.getElementById(firstInvalid.id)?.focus();
  return !firstInvalid;
}

watch(email, () => (emailError.value = ''));
watch(firstName, () => (firstNameError.value = ''));
watch(lastName, () => (lastNameError.value = ''));
watch(password, () => (passwordError.value = ''));
watch(confirmation, () => (confirmationError.value = ''));

async function handleSubmit() {
  if (isSaving.value || !validate()) return;
  errorMessage.value = '';
  isSaving.value = true;
  const { error, hasSession, isExisting } = await signUp({
    email: email.value.trim(),
    password: password.value,
    firstName: firstName.value,
    lastName: lastName.value,
  });
  isSaving.value = false;
  if (error) {
    errorMessage.value = getAuthErrorMessage(error);
    return;
  }
  if (isExisting) {
    errorMessage.value = EMAIL_ALREADY_REGISTERED_MESSAGE;
    return;
  }
  if (hasSession) {
    await navigateTo(HOME_PATH);
    return;
  }
  isDone.value = true;
}

async function handleCodeSubmit() {
  codeError.value = '';
  isVerifying.value = true;
  const { error } = await verifySignUpCode(email.value.trim(), code.value);
  if (error) {
    isVerifying.value = false;
    codeError.value = getAuthErrorMessage(error);
    code.value = '';
    return;
  }
  const { data: status } = await getMfaStatus();
  await navigateTo(getMfaPath(status));
  isVerifying.value = false;
}

async function handleResend() {
  resendMessage.value = '';
  const { error } = await resendVerificationEmail(email.value.trim());
  if (error) codeError.value = getAuthErrorMessage(error);
  else resendMessage.value = EMAIL_CODE_RESENT_MESSAGE;
}

const FIELD_CLASS =
  'mt-2 h-13 w-full rounded-lg border px-3.5 text-base text-ink placeholder:text-muted focus-visible:outline-2';
</script>

<template>
  <AuthEduidCard
    title="Maak je eduID aan"
    description="Vul je gegevens in om een account aan te maken."
  >
    <div v-if="isDone">
      <p class="text-sm text-muted">{{ getResetCodeSentMessage(maskEmail(email)) }}</p>
      <form class="mt-6" @submit.prevent="handleCodeSubmit">
        <AuthCodeInput
          id="signup-code"
          v-model="code"
          :label="EMAIL_CODE_LABEL"
          is-autofocused
          :error="codeError"
        />
        <AuthPrimaryButton type="submit" :disabled="isVerifying">
          {{ isVerifying ? 'Bezig met controleren...' : 'Code bevestigen' }}
        </AuthPrimaryButton>
      </form>
      <AuthInfoBox title="Geen e-mail gekregen?">
        Kijk ook in je map met spam of ongewenste e-mail. Nog steeds niets? Vraag een nieuwe code aan.
      </AuthInfoBox>
      <button
        type="button"
        class="mt-4 text-sm font-medium text-brand underline focus-visible:outline-2 focus-visible:outline-brand"
        @click="handleResend"
      >
        {{ RESEND_EMAIL_CODE_LABEL }}
      </button>
      <p v-if="resendMessage" role="status" class="mt-2 text-sm text-brand">{{ resendMessage }}</p>
    </div>

    <form v-else novalidate @submit.prevent="handleSubmit">
      <AuthEmailInput id="email" v-model="email" :error="emailError" />
      <div class="mt-5">
        <label for="first-name" class="block text-sm font-medium text-ink">Voornaam</label>
        <input
          id="first-name"
          v-model="firstName"
          type="text"
          required
          :aria-invalid="Boolean(firstNameError)"
          :aria-describedby="firstNameError ? 'first-name-error' : undefined"
          autocomplete="given-name"
          :class="[FIELD_CLASS, firstNameError ? 'border-danger focus-visible:outline-danger' : 'border-line focus-visible:outline-brand']"
        />
        <p v-if="firstNameError" id="first-name-error" role="alert" class="mt-2 flex items-center gap-1.5 text-sm text-danger">
          <PaveAssetIcon name="IconExclamationCircle" class="size-4" />
          {{ firstNameError }}
        </p>
      </div>
      <div class="mt-5">
        <label for="last-name" class="block text-sm font-medium text-ink">Achternaam</label>
        <input
          id="last-name"
          v-model="lastName"
          type="text"
          required
          :aria-invalid="Boolean(lastNameError)"
          :aria-describedby="lastNameError ? 'last-name-error' : undefined"
          autocomplete="family-name"
          :class="[FIELD_CLASS, lastNameError ? 'border-danger focus-visible:outline-danger' : 'border-line focus-visible:outline-brand']"
        />
        <p v-if="lastNameError" id="last-name-error" role="alert" class="mt-2 flex items-center gap-1.5 text-sm text-danger">
          <PaveAssetIcon name="IconExclamationCircle" class="size-4" />
          {{ lastNameError }}
        </p>
      </div>

      <AuthPasswordInput
        id="new-password"
        v-model="password"
        class="mt-5"
        label="Wachtwoord"
        placeholder="Kies een wachtwoord"
        autocomplete="new-password"
        :error="passwordError"
        :state="passwordState"
        rules-id="password-rules"
        is-copy-blocked
      />
      <AuthPasswordRules
        id="password-rules"
        :rules="rules"
        :is-started="password.length > 0"
        :shows-errors="hasTriedSubmit"
      />
      <AuthPasswordInput
        id="confirm-password"
        v-model="confirmation"
        class="mt-5"
        label="Herhaal je wachtwoord"
        placeholder="Vul je wachtwoord nog een keer in"
        autocomplete="new-password"
        :error="confirmationError"
        :state="confirmationState"
        :status="confirmationStatus"
        :hint="REPEAT_PASSWORD_HINT"
        is-copy-blocked
        is-paste-blocked
        @blur="hasLeftConfirmation = true"
      />

      <p v-if="errorMessage" role="alert" class="mt-4 text-sm text-danger">
        {{ errorMessage }}
      </p>

      <AuthPrimaryButton type="submit" :disabled="isSaving">
        {{ isSaving ? 'Bezig met aanmaken...' : 'Account aanmaken' }}
      </AuthPrimaryButton>
    </form>

    <p class="mt-6 text-sm text-muted">
      Heb je al een eduID?
      <NuxtLink to="/login" class="font-medium text-brand underline">Inloggen</NuxtLink>
    </p>
  </AuthEduidCard>
</template>
