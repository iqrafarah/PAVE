<script setup lang="ts">
// Sollicitaties: every application in one list, with where it stands, its deadline and your note. Ayla's chatbox sits
// on it, as on Vacatures, so you can ask her about them or let her update one.
definePageMeta({ showsChats: true });
useHead({ title: `${APPLY_APPLICATIONS_TITLE} - PAVE` });

useScreenChat();
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView :seeing="APPLY_APPLICATIONS_TITLE" :pill="{ label: APPLY_APPLICATIONS_TITLE, icon: 'IconBriefcaseSolid' }">
      <template #empty>
        <div class="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-surface pb-[max(10rem,var(--ayla-float-height,10rem))]">
          <LayoutPageHeader :title="APPLY_APPLICATIONS_TITLE" />
          <div class="mx-auto w-full max-w-[66.625rem] flex-1 px-4 pt-8 sm:px-13.25">
            <ClientOnly><ApplyApplicationsList /></ClientOnly>
          </div>
        </div>
      </template>
    </AylaChatView>
  </div>
</template>
