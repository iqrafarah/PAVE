<script setup lang="ts">
definePageMeta({ layout: 'auth' });

const { signOut } = useAuth();

const errorMessage = ref('');

async function handleBackToLogin() {
  errorMessage.value = '';
  const { error } = await signOut();
  if (error) errorMessage.value = getAuthErrorMessage(error);
}
</script>

<template>
  <AuthEduidCard
    eyebrow="Wachtwoord hersteld"
    title="Wachtwoord gewijzigd"
    description="Je nieuwe wachtwoord is opgeslagen. Je kunt er nu mee inloggen bij PAVE."
  >
    <template #icon>
      <PaveAssetIcon name="IconCheckCircle" class="size-5" />
    </template>

    <AuthInfoBox title="Tweestapsverificatie staat nog aan">
      Als je je wachtwoord herstelt, verandert je extra beveiliging niet. Houd je
      authenticator-app bij de hand als je inlogt.
    </AuthInfoBox>

    <p v-if="errorMessage" role="alert" class="mt-4 text-sm text-danger">
      {{ errorMessage }}
    </p>
    <AuthPrimaryButton @click="handleBackToLogin">
      Terug naar inloggen
    </AuthPrimaryButton>
  </AuthEduidCard>
</template>
