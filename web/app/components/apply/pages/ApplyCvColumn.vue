<script setup lang="ts">
// Zuil: modern. A dark band across the top with the name in capitals, the photo half over its edge, and two columns
// below: contact, skills and education on the left, the rest on the right.
const { cv, name, photo } = useApplyPage();
</script>

<template>
  <div class="flex flex-col">
    <ApplyCvPersonal class="relative z-10">
      <div class="ap-bg-dark relative flex flex-col items-start gap-[6px] pb-[34px] pr-[44px] pt-[48px]" :class="photo ? 'pl-[190px]' : 'pl-[44px]'">
        <span translate="no" class="ap-f-display break-words text-[28px] font-black uppercase tracking-[2.4px] text-white">{{ name }}</span>
        <span translate="no" v-if="cv.headline" class="text-[11px] font-medium text-white/80">{{ cv.headline }}</span>
        <span class="ap-bg-accent mt-[6px] h-[3px] w-[40px] rounded-full" />
        <ApplyCvPhoto :size="116" ring="#fff" :ring-width="5" class="absolute bottom-[-46px] left-[44px]" />
      </div>
    </ApplyCvPersonal>
    <div class="flex items-start gap-[30px] px-[44px] pb-[44px]" :class="photo ? 'pt-[70px]' : 'pt-[34px]'">
      <div data-page-region class="flex w-[170px] shrink-0 flex-col gap-[22px]">
        <ApplyCvPersonal>
          <div class="flex flex-col gap-[9px]">
            <ApplyCvSectionTitle :title="APPLY_CONTACT_HEADING" look="caps" />
            <ApplyCvContact />
          </div>
        </ApplyCvPersonal>
        <ApplyCvSkills look="pills" title-look="caps" :gap="9" />
        <ApplyCvSections title-look="caps" entry-look="stacked" :kinds="['education', 'certificates']" />
      </div>
      <div data-page-region class="flex min-w-0 flex-1 flex-col gap-[22px]">
        <ApplyCvProfile title-look="caps" />
        <ApplyCvSections title-look="caps" entry-look="dateRight" :kinds="['experience', 'projects']" />
      </div>
    </div>
  </div>
</template>
