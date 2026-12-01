<script setup lang="ts">
import type { MfaStatus } from '~/utils/auth/mfaRoutes';

definePageMeta({ layout: 'auth' });

const RESEND_WAIT_SECONDS = 60;
const ONE_SECOND_MS = 1000;
const EMAIL_STEP_INDEX = 0;
const EMAIL_CODE_STEP_INDEX = 1;

const { sendPasswordResetCode, verifyPasswordResetCode } = useAuth();
const { getMfaStatus } = useMfa();

const email = ref('');
const code = ref('');
const isCodeSent = ref(false);
const isBusy = ref(false);
const sendError = ref('');
const codeError = ref('');
const resendMessage = ref('');
const resendSecondsLeft = ref(0);
let resendTimer: ReturnType<typeof setInterval> | undefined;

const verifyButtonLabel = computed(() => {
  if (isBusy.value) return 'Bezig met controleren...';
  if (codeError.value) return 'Opnieuw proberen';
  return 'Code bevestigen';
});
const codeSentMessage = computed(() =>
  getResetCodeSentMessage(maskEmail(email.value)),
);
const isResendWaiting = computed(() => resendSecondsLeft.value > 0);
const resendButtonLabel = computed(() =>
  isResendWaiting.value
    ? getResendCountdownLabel(resendSecondsLeft.value)
    : RESEND_EMAIL_CODE_LABEL,
);

async function sendCode() {
  sendError.value = '';
  isBusy.value = true;
  const { error } = await sendPasswordResetCode(email.value);
  isBusy.value = false;

  if (!error) {
    startResendCountdown();
    return true;
  }

  sendError.value = getAuthErrorMessage(error);
  return false;
}

async function handleEmailSubmit() {
  isCodeSent.value = await sendCode();
}

async function handleResend() {
  resendMessage.value = '';
  const isSent = await sendCode();
  if (isSent) resendMessage.value = EMAIL_CODE_RESENT_MESSAGE;
}

function goBackToEmail() {
  stopResendCountdown();
  code.value = '';
  codeError.value = '';
  resendMessage.value = '';
  isCodeSent.value = false;
}

function startResendCountdown() {
  stopResendCountdown();
  resendSecondsLeft.value = RESEND_WAIT_SECONDS;
  resendTimer = setInterval(countDownOneSecond, ONE_SECOND_MS);
}

function countDownOneSecond() {
  resendSecondsLeft.value -= 1;
  if (resendSecondsLeft.value <= 0) stopResendCountdown();
}

function stopResendCountdown() {
  clearInterval(resendTimer);
  resendSecondsLeft.value = 0;
}

async function handleCodeSubmit() {
  codeError.value = '';
  isBusy.value = true;
  const { error } = await verifyPasswordResetCode(email.value, code.value);
  if (error) {
    isBusy.value = false;
    codeError.value = getAuthErrorMessage(error);
    code.value = '';
    return;
  }

  const { data: status } = await getMfaStatus();
  await navigateTo(getPathAfterResetCode(status));
  isBusy.value = false;
}

function getPathAfterResetCode(status: MfaStatus | null) {
  if (status === 'needs-setup') return SET_PASSWORD_PATH;
  return MFA_VERIFY_PATH;
}

onBeforeUnmount(stopResendCountdown);
</script>

<template>
  <AuthEduidCard
    v-if="!isCodeSent"
    title="Wachtwoord vergeten?"
    :description="RESET_EMAIL_INSTRUCTION"
  >
    <template #steps>
      <AuthSteps :steps="RESET_STEPS" :current-index="EMAIL_STEP_INDEX" />
    </template>

    <template #icon>
      <PaveAssetIcon name="IconMail" class="size-5" />
    </template>

    <form @submit.prevent="handleEmailSubmit">
      <AuthEmailInput id="email" v-model="email" />
      <p v-if="sendError" role="alert" class="mt-4 text-sm text-danger">
        {{ sendError }}
      </p>
      <AuthPrimaryButton type="submit" :disabled="isBusy">
        {{ isBusy ? 'Bezig met versturen...' : 'Code versturen' }}
      </AuthPrimaryButton>
    </form>

    <AuthBackToLogin @click="navigateTo('/login')" />
  </AuthEduidCard>

  <AuthEduidCard v-else title="Check je inbox" :description="RESET_CODE_INSTRUCTION">
    <template #steps>
      <AuthSteps :steps="RESET_STEPS" :current-index="EMAIL_CODE_STEP_INDEX" />
    </template>

    <template #icon>
      <PaveAssetIcon name="IconMailOpen" class="size-5" />
    </template>

    <p class="text-sm text-muted">{{ codeSentMessage }}</p>
    <p class="mt-1 text-sm text-muted">
      {{ WRONG_EMAIL_PROMPT }}
      <button
        type="button"
        class="font-medium text-brand underline focus-visible:outline-2 focus-visible:outline-brand"
        @click="goBackToEmail"
      >
        {{ WRONG_EMAIL_LINK }}
      </button>
    </p>

    <form class="mt-6" @submit.prevent="handleCodeSubmit">
      <AuthCodeInput
        id="reset-code"
        v-model="code"
        :label="EMAIL_CODE_LABEL"
        is-autofocused
        :error="codeError"
      />
      <AuthPrimaryButton type="submit" :disabled="isBusy">
        {{ verifyButtonLabel }}
      </AuthPrimaryButton>
    </form>

    <AuthInfoBox title="Geen e-mail gekregen?">
      Wacht een paar minuten en kijk ook in je map met spam of ongewenste
      e-mail. Nog steeds niets? Vraag een nieuwe code aan.
    </AuthInfoBox>

    <button
      type="button"
      :disabled="isBusy || isResendWaiting"
      class="mt-4 text-sm font-medium text-brand underline focus-visible:outline-2 focus-visible:outline-brand disabled:text-muted disabled:no-underline"
      @click="handleResend"
    >
      {{ resendButtonLabel }}
    </button>
    <p v-if="resendMessage" role="status" class="mt-2 text-sm text-brand">
      {{ resendMessage }}
    </p>
    <p v-if="sendError" role="alert" class="mt-2 text-sm text-danger">
      {{ sendError }}
    </p>

    <AuthBackToLogin @click="navigateTo('/login')" />
  </AuthEduidCard>
</template>
