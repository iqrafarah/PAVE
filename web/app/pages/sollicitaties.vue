<script setup lang="ts">
// Sollicitaties: every application in one list, with where it stands, its deadline and your note.
useHead({ title: `${APPLY_APPLICATIONS_TITLE} - PAVE` });
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface">
    <header class="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-7.5 sm:px-13.25">
      <div class="justify-self-start"><LayoutMenuLogo /></div>
      <div class="flex items-center justify-center gap-2">
        <AylaSlashIcon class="h-7.5 w-4.5" />
        <h1 class="text-3xl font-semibold text-brand max-sm:text-2xl">{{ APPLY_APPLICATIONS_TITLE }}</h1>
      </div>
    </header>
    <div class="mx-auto w-full max-w-250 flex-1 px-4 pb-10 pt-8 sm:px-6">
      <ClientOnly><ApplyApplicationsList /></ClientOnly>
    </div>
  </div>
</template>
