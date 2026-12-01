<script setup lang="ts">
// Kring: the photo in the middle of rings of colour, the name in spaced capitals under it, and everything centred under
// that, with titles between two thin lines. Without a photo the rings go around a person icon, never initials.
const { cv, name, photo } = useApplyPage();
const size = computed(() => (photo.value ? 190 : 120));
</script>

<template>
  <div data-page-region class="relative isolate flex flex-col gap-[22px] px-[56px] pb-[44px] pt-[30px]">
    <span class="ap-bg-tint absolute inset-x-0 top-0 -z-10" :style="{ height: photo ? '125px' : '90px' }" />
    <ApplyCvPersonal>
      <div class="flex flex-col items-center gap-[8px] text-center">
        <div class="relative flex items-center justify-center" :style="{ width: `${size}px`, height: `${size}px` }" aria-hidden="true">
          <span class="ap-ring absolute inset-0 rounded-full opacity-[0.12]" />
          <span class="ap-ring absolute rounded-full opacity-[0.22]" :style="{ inset: `${size * 0.1}px` }" />
          <span class="absolute rounded-full ap-bg-white" :style="{ inset: `${size * 0.2}px` }" />
          <span class="ap-ring absolute rounded-full opacity-55" :style="{ inset: `${size * 0.2}px`, borderWidth: '1.5px' }" />
          <ApplyCvPhoto v-if="photo" :size="size * 0.56" class="relative" />
          <ApplyPageIcon v-else name="user" :size="size * 0.22" class="ap-c-accent relative" />
        </div>
        <span translate="no" class="ap-f-display ap-c-dark break-words text-[26px] font-light uppercase tracking-[5px]">{{ name }}</span>
        <span translate="no" v-if="cv.headline" class="ap-c-accent text-[10.5px] font-semibold">{{ cv.headline }}</span>
        <ApplyCvContact is-row class="justify-center pt-[4px]" />
      </div>
    </ApplyCvPersonal>
    <div class="flex flex-col gap-[20px]">
      <ApplyCvProfile title-look="centered" />
      <ApplyCvSections title-look="centered" entry-look="dateRight" :spacing="20" />
      <ApplyCvSkills look="outline" title-look="centered" />
    </div>
  </div>
</template>
