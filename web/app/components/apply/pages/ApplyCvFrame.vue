<script setup lang="ts">
// Kader: minimal. Lots of white, the name in serif in the middle, thin lines, quiet titles and the dates on the left.
const { cv, name } = useApplyPage();
</script>

<template>
  <div data-page-region class="flex flex-col gap-[24px] px-[60px] py-[56px]">
    <ApplyCvPersonal>
      <div class="flex flex-col items-center gap-[8px] text-center">
        <ApplyCvPhoto :size="70" />
        <span translate="no" class="ap-f-display ap-c-ink break-words text-[34px] font-normal tracking-[0.6px]">{{ name }}</span>
        <span translate="no" v-if="cv.headline" class="ap-c-muted text-[8.5px] font-medium uppercase tracking-[3px]">{{ cv.headline }}</span>
        <ApplyCvContact is-row icon-color="var(--ap-muted)" class="justify-center pt-[6px]" />
      </div>
    </ApplyCvPersonal>
    <span class="ap-bg-ink h-[0.6px] opacity-85" />
    <ApplyCvProfile title-look="quiet" />
    <ApplyCvSections title-look="quiet" entry-look="dateLeft" :spacing="24" />
    <ApplyCvSkills look="list" title-look="quiet" :gap="9" />
  </div>
</template>
