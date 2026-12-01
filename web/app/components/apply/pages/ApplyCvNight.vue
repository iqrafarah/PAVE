<script setup lang="ts">
// Nacht: business. A dark side column with the photo in a rounded square, contact and skills; icons before the titles,
// the dates in their own column.
const { cv, name } = useApplyPage();
</script>

<template>
  <div class="flex items-start">
    <div data-page-region class="flex shrink-0 flex-col gap-[28px] px-[26px] pt-[44px]" :style="{ width: `${APPLY_NIGHT_SIDE}px` }">
      <ApplyCvPhoto :size="128" :radius="22" />
      <ApplyCvPersonal on-dark>
        <div class="flex flex-col gap-[10px]">
          <ApplyCvSectionTitle :title="APPLY_CONTACT_HEADING" look="quiet" on-dark />
          <ApplyCvContact on-dark icon-color="var(--ap-accent)" />
        </div>
      </ApplyCvPersonal>
      <ApplyCvSkills look="pills" title-look="quiet" on-dark />
    </div>
    <div data-page-region class="flex min-w-0 flex-1 flex-col gap-[22px] px-[32px] pb-[44px] pt-[48px]">
      <ApplyCvPersonal>
        <div class="flex flex-col gap-[5px]">
          <span translate="no" class="ap-f-display ap-c-dark break-words text-[30px] font-extrabold">{{ name }}</span>
          <span translate="no" v-if="cv.headline" class="ap-c-accent text-[11.5px] font-semibold">{{ cv.headline }}</span>
        </div>
      </ApplyCvPersonal>
      <ApplyCvProfile title-look="icon" />
      <ApplyCvSections title-look="icon" entry-look="dateLeft" :spacing="22" />
    </div>
  </div>
</template>
