<script setup lang="ts">
// Koraal: creative. Large circles of colour behind the photo, a big rounded name over two lines, titles on pills and a
// timeline.
const { cv, isEditing } = useApplyPage();

/** "Ravi" and "Santoso": the first name big on its own line. */
const nameLines = computed(() => {
  const [first = '', ...rest] = cv.value.name.split(' ');
  return [first, rest.join(' ')];
});
</script>

<template>
  <div data-page-region class="relative isolate flex flex-col gap-[22px] overflow-hidden px-[44px] pb-[44px] pt-[52px]">
    <span class="ap-bg-tint absolute right-[-120px] top-[-150px] -z-10 size-[330px] rounded-full" />
    <span class="ap-bg-accent absolute right-[80px] top-[75px] -z-10 size-[130px] rounded-full opacity-85" />
    <ApplyCvPersonal>
      <div class="flex items-center gap-[16px]">
        <div class="flex min-w-0 flex-1 flex-col gap-[4px]">
          <template v-if="cv.name">
            <span translate="no" class="ap-f-display ap-c-dark break-words text-[40px] font-extrabold leading-[1.1]">{{ nameLines[0] }}</span>
            <span translate="no" v-if="nameLines[1]" class="ap-f-display ap-c-accent break-words text-[26px] font-bold">{{ nameLines[1] }}</span>
          </template>
          <span v-else class="ap-f-display ap-c-muted text-[36px] font-extrabold">{{ isEditing ? APPLY_NAME : ' ' }}</span>
          <span translate="no" v-if="cv.headline" class="ap-f-display ap-c-ink pt-[4px] text-[11.5px] font-semibold">{{ cv.headline }}</span>
          <ApplyCvContact is-row class="pt-[8px]" />
        </div>
        <ApplyCvPhoto :size="128" ring="#fff" :ring-width="6" class="mr-[8px]" />
      </div>
    </ApplyCvPersonal>
    <ApplyCvProfile title-look="pill" />
    <ApplyCvSections title-look="pill" entry-look="timeline" :spacing="20" />
    <ApplyCvSkills look="pills" title-look="pill" />
  </div>
</template>
