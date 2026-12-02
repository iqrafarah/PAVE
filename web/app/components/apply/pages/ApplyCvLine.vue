<script setup lang="ts">
// Lijn: a timeline down the page. A clear header, contact in one row, and every entry as a point on the line with its
// dates in monospace.
const { cv, name } = useApplyPage();
</script>

<template>
  <div data-page-region class="flex flex-col gap-[24px] px-[48px] py-[50px]">
    <div class="relative pb-[4px]">
      <ApplyCvPersonal>
        <div class="flex items-center gap-[18px]">
          <ApplyCvPhoto :size="74" ring="var(--ap-tint)" :ring-width="4" />
          <div class="flex min-w-0 flex-1 flex-col gap-[5px]">
            <span translate="no" class="ap-f-display ap-c-ink break-words text-[30px] font-bold">{{ name }}</span>
            <span translate="no" v-if="cv.headline" class="ap-f-mono ap-c-accent text-[10px] font-medium">{{ cv.headline }}</span>
            <ApplyCvContact is-row class="pt-[4px]" />
          </div>
        </div>
      </ApplyCvPersonal>
      <span class="ap-bg-accent absolute inset-x-0 bottom-[-14px] h-[3px]" />
    </div>
    <ApplyCvProfile title-look="caps" class="mt-[10px]" />
    <ApplyCvSections title-look="caps" entry-look="timeline" :spacing="20" />
    <ApplyCvSkills look="outline" title-look="caps" :gap="9" />
  </div>
</template>
