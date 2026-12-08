<script setup lang="ts">
// Sollicitaties: every application in one list, with where it stands, its deadline and your note.
useHead({ title: `${APPLY_APPLICATIONS_TITLE} - PAVE` });
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-surface">
    <LayoutPageHeader :title="APPLY_APPLICATIONS_TITLE" />
    <div class="mx-auto w-full max-w-[66.625rem] flex-1 px-4 pb-10 pt-8 sm:px-13.25">
      <ClientOnly><ApplyApplicationsList /></ClientOnly>
    </div>
  </div>
</template>
