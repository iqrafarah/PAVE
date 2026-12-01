<script setup lang="ts">
// Salie: elegant. A soft side column with the photo, contact and skills; the name and titles in serif.
const { cv, name } = useApplyPage();
</script>

<template>
  <div class="flex items-start">
    <div data-page-region class="flex shrink-0 flex-col gap-[28px] px-[24px] pt-[50px]" :style="{ width: `${APPLY_SAGE_SIDE}px` }">
      <ApplyCvPhoto :size="118" ring="#fff" :ring-width="5" class="self-center" />
      <ApplyCvPersonal>
        <div class="flex flex-col gap-[10px]">
          <ApplyCvSectionTitle :title="APPLY_CONTACT_HEADING" look="quiet" />
          <ApplyCvContact />
        </div>
      </ApplyCvPersonal>
      <ApplyCvSkills look="soft" title-look="quiet" />
    </div>
    <div data-page-region class="flex min-w-0 flex-1 flex-col gap-[24px] px-[34px] pb-[44px] pt-[54px]">
      <ApplyCvPersonal>
        <div class="flex flex-col gap-[8px]">
          <span translate="no" class="ap-f-display ap-c-ink break-words text-[31px] font-normal">{{ name }}</span>
          <span translate="no" v-if="cv.headline" class="ap-c-accent text-[9.5px] font-semibold uppercase tracking-[2.2px]">{{ cv.headline }}</span>
        </div>
      </ApplyCvPersonal>
      <ApplyCvProfile title-look="serif" />
      <ApplyCvSections title-look="serif" entry-look="dateRight" :spacing="24" />
    </div>
  </div>
</template>
