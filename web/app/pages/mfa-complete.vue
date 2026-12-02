<script setup lang="ts">
definePageMeta({ layout: 'auth' });
</script>

<template>
  <AuthEduidCard
    eyebrow="Instellen gelukt"
    title="Alles staat klaar"
    description="Tweestapsverificatie staat nu aan voor je PAVE-account."
  >
    <template #icon>
      <PaveAssetIcon name="IconCheckCircle" class="size-5" />
    </template>

    <AuthInfoBox title="Je portfolio is extra beveiligd">
      Log je de volgende keer in? Gebruik dan je wachtwoord en een code uit je
      authenticator-app. Houd de app op je telefoon.
    </AuthInfoBox>

    <AuthPrimaryButton @click="navigateTo(HOME_PATH)">
      Verder naar PAVE
    </AuthPrimaryButton>
  </AuthEduidCard>
</template>
