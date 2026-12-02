<script setup lang="ts">
// Schuin: the richest design. A dark band set at a slant with the name in big capitals and a stripe of colour, the photo
// over its edge, and two columns: a timeline, and the short facts on a soft panel.
const { cv, name } = useApplyPage();
</script>

<template>
  <div class="flex flex-col">
    <ApplyCvPersonal class="relative z-10">
      <div class="relative h-[190px]">
        <span class="ap-bg-accent ap-slant absolute inset-x-0 top-0 h-[198px]" />
        <span class="ap-bg-dark ap-slant absolute inset-x-0 top-0 h-[190px]" />
        <div class="relative flex items-start gap-[16px] px-[44px] pt-[44px]">
          <div class="flex min-w-0 flex-1 flex-col gap-[6px]">
            <span translate="no" class="ap-f-display line-clamp-2 break-words text-[32px] font-black uppercase leading-[1.1] tracking-[1px] text-white">{{ name }}</span>
            <span translate="no" v-if="cv.headline" class="ap-c-tint text-[11px] font-semibold">{{ cv.headline }}</span>
            <ApplyCvContact is-row on-dark icon-color="var(--ap-tint)" class="pt-[6px]" />
          </div>
          <ApplyCvPhoto :size="112" ring="#fff" :ring-width="5" class="mt-[34px]" />
        </div>
      </div>
    </ApplyCvPersonal>
    <div class="flex flex-col gap-[22px] px-[44px] pb-[44px] pt-[18px]">
      <ApplyCvProfile title-look="slash" />
      <div class="flex items-start gap-[26px]">
        <div data-page-region class="min-w-0 flex-1">
          <ApplyCvSections title-look="slash" entry-look="timeline" :kinds="['experience', 'projects']" :spacing="20" />
        </div>
        <div data-page-region class="w-[190px] shrink-0">
          <div data-page-panel data-fill="color-mix(in srgb, var(--ap-tint) 70%, transparent)" data-radius="10" data-padding="14" class="flex flex-col gap-[20px] p-[14px]">
            <ApplyCvSections title-look="slash" entry-look="stacked" :kinds="['education', 'certificates']" :spacing="20" />
            <ApplyCvSkills look="outline" title-look="slash" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
