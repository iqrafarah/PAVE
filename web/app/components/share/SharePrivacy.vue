<script setup lang="ts">
// iOS SharePrivacySheet: what sharing means, in plain words.
defineEmits<{ back: [] }>();
</script>

<template>
  <article class="flex min-h-full flex-col">
    <SharePaneHeader :title="SHARE_PRIVACY" @back="$emit('back')" />
    <dl class="mx-auto flex w-full max-w-160 flex-col gap-5 p-6 max-sm:p-4">
      <div v-for="part in SHARE_PRIVACY_TEXT" :key="part.title" class="flex flex-col gap-1">
        <dt class="text-sm font-semibold text-heading">{{ part.title }}</dt>
        <dd class="text-sm text-subtle">{{ part.text }}</dd>
      </div>
    </dl>
  </article>
</template>
