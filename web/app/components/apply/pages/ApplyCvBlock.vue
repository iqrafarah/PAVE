<script setup lang="ts">
import type { ApplySectionKind } from '~/types/apply';

// Tegel: every part on its own white tile on a soft page, as in a bento grid. A tile of colour with the photo and the
// name on top, the story on the left, the short facts on the right. The tiles themselves are drawn by the pages, so
// one that runs over two pages is whole on both.
const MAIN: ApplySectionKind[] = ['experience', 'projects'];
const TILE = { 'data-page-panel': '', 'data-fill': '#fff', 'data-radius': '14', 'data-padding': '16' };

const { cv, name, isEditing } = useApplyPage();
const kinds = computed(() => applyVisibleSections(cv.value).filter((section) => section.entries.some((entry) => entry.isVisible)).map((section) => section.kind));
</script>

<template>
  <div class="flex flex-col gap-[12px] p-[28px]">
    <ApplyCvPersonal>
      <div class="ap-bg-accent relative flex items-center gap-[18px] overflow-hidden rounded-[18px] p-[22px]">
        <span class="absolute right-[-30px] top-[-40px] size-[120px] rounded-full bg-white/10" />
        <ApplyCvPhoto :size="92" :radius="18" ring="rgb(255 255 255 / 0.9)" :ring-width="3" class="relative" />
        <div class="relative flex min-w-0 flex-1 flex-col gap-[5px]">
          <span translate="no" class="ap-f-display break-words text-[28px] font-extrabold text-white">{{ name }}</span>
          <span translate="no" v-if="cv.headline" class="text-[11px] font-medium text-white/85">{{ cv.headline }}</span>
          <ApplyCvContact is-row on-dark class="pt-[6px]" />
        </div>
      </div>
    </ApplyCvPersonal>
    <div class="flex items-start gap-[12px]">
      <div data-page-region class="flex min-w-0 flex-1 flex-col gap-[12px]">
        <div v-if="cv.profile || isEditing" v-bind="TILE" class="p-[16px]"><ApplyCvProfile title-look="icon" /></div>
        <div v-for="kind in kinds.filter((kind) => MAIN.includes(kind))" :key="kind" v-bind="TILE" class="p-[16px]">
          <ApplyCvSections title-look="icon" entry-look="dateRight" :kinds="[kind]" />
        </div>
      </div>
      <div data-page-region class="flex w-[180px] shrink-0 flex-col gap-[12px]">
        <div v-if="cv.skills.length" v-bind="TILE" class="p-[16px]"><ApplyCvSkills look="pills" title-look="icon" icon="lightBulb" /></div>
        <div v-for="kind in kinds.filter((kind) => !MAIN.includes(kind))" :key="kind" v-bind="TILE" class="p-[16px]">
          <ApplyCvSections title-look="icon" entry-look="stacked" :kinds="[kind]" />
        </div>
      </div>
    </div>
  </div>
</template>
