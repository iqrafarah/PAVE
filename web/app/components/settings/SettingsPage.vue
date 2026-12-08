<script setup lang="ts">
// As wide as the vault (up to 60rem, in the middle), so the settings use the screen instead of a phone-wide column.
defineProps<{ title: string }>();
useScreenChat();
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView screen="settings">
      <template #empty>
        <div class="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable_both-edges] bg-surface px-4 pb-[max(10rem,var(--ayla-float-height,10rem))] sm:px-13.25">
          <SettingsPageHeader :title="title" :back-to="SETTINGS_PATH" :back-label="SETTINGS_TITLE" />
          <div class="mx-auto flex w-full max-w-240 flex-col gap-3 pt-4">
            <slot />
          </div>
        </div>
      </template>
    </AylaChatView>
  </div>
</template>
