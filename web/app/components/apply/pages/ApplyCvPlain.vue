<script setup lang="ts">
// Helder: the plain one. One column, the name on the left, titles in capitals with a line, no colour blocks, so every
// application system reads it the way it is meant.
const { cv, name } = useApplyPage();
</script>

<template>
  <div data-page-region class="flex flex-col gap-[20px] px-[52px] pb-[44px] pt-[52px]">
    <ApplyCvPersonal>
      <div class="flex items-start gap-[18px]">
        <div class="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span translate="no" class="ap-f-display break-words text-[26px] font-bold" :class="cv.name ? 'ap-c-ink' : 'ap-c-muted'">{{ name }}</span>
          <span translate="no" v-if="cv.headline" class="ap-c-accent text-[11px] font-medium">{{ cv.headline }}</span>
          <ApplyCvContact is-row icon-color="var(--ap-muted)" class="pt-[6px]" />
        </div>
        <ApplyCvPhoto :size="64" :radius="8" />
      </div>
    </ApplyCvPersonal>
    <span class="ap-bg-ink h-[1.2px]" />
    <ApplyCvProfile title-look="caps" />
    <ApplyCvSections title-look="caps" entry-look="dateRight" :spacing="20" />
    <ApplyCvSkills look="list" title-look="caps" :gap="9" />
  </div>
</template>
