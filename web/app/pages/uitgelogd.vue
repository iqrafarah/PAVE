<script setup lang="ts">
// Shown when the session ended elsewhere, for example because the password was changed on another device (iOS
// SessionEndedView). The session guard brings you here; signing out yourself goes straight to the login screen.
definePageMeta({ layout: 'auth' });
useHead({ title: `${SESSION_ENDED_TITLE} - PAVE` });
</script>

<template>
  <AuthEduidCard :eyebrow="SESSION_ENDED_EYEBROW" :title="SESSION_ENDED_TITLE" :description="SESSION_ENDED_MESSAGE">
    <template #icon>
      <PaveAssetIcon name="IconSignOut" class="size-5" />
    </template>

    <AuthInfoBox :title="SESSION_ENDED_NOT_YOU_TITLE">{{ SESSION_ENDED_NOT_YOU_MESSAGE }}</AuthInfoBox>

    <AuthPrimaryButton @click="navigateTo('/login')">{{ SESSION_ENDED_SIGN_IN }}</AuthPrimaryButton>
  </AuthEduidCard>
</template>
