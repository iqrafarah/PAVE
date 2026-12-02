<script setup lang="ts">
definePageMeta({ layout: 'auth' });

const { isPasswordReset, signOut } = useAuth();
const { verifyCode } = useMfa();

const code = ref('');
const errorMessage = ref('');
const isVerifying = ref(false);

const RESET_AUTHENTICATOR_STEP_INDEX = 2;

const eyebrow = computed(() =>
  isPasswordReset.value ? 'Wachtwoord herstellen' : 'Tweestapsverificatie',
);
const nextPath = computed(() =>
  isPasswordReset.value ? SET_PASSWORD_PATH : HOME_PATH,
);
const buttonLabel = computed(() => {
  if (isVerifying.value) return 'Bezig met controleren...';
  if (errorMessage.value) return 'Opnieuw proberen';
  return 'Bevestigen';
});

async function handleSubmit() {
  errorMessage.value = '';
  isVerifying.value = true;
  const { error } = await verifyCode(code.value);
  isVerifying.value = false;

  if (error) {
    errorMessage.value = getAuthErrorMessage(error);
    code.value = '';
    return;
  }
  await navigateTo(nextPath.value);
}
</script>

<template>
  <AuthEduidCard
    :eyebrow="eyebrow"
    :title="AUTHENTICATOR_HEADING"
    :description="AUTHENTICATOR_INSTRUCTION"
  >
    <template v-if="isPasswordReset" #steps>
      <AuthSteps :steps="RESET_STEPS" :current-index="RESET_AUTHENTICATOR_STEP_INDEX" />
    </template>

    <template #icon>
      <PaveAssetIcon name="IconDevicePhoneMobile" class="size-5" />
    </template>

    <form @submit.prevent="handleSubmit">
      <AuthCodeInput
        id="verification-code"
        v-model="code"
        :label="AUTHENTICATOR_CODE_LABEL"
        is-autofocused
        :hint="AUTHENTICATOR_CODE_HINT"
        :error="errorMessage"
      />
      <AuthPrimaryButton type="submit" :disabled="isVerifying">
        {{ buttonLabel }}
      </AuthPrimaryButton>
    </form>

    <AuthInfoBox title="Kun je niet bij je authenticator-app?">
      Neem contact op via <AuthSupportLink />.
    </AuthInfoBox>

    <AuthBackToLogin @click="signOut" />
  </AuthEduidCard>
</template>
