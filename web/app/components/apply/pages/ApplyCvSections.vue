<script setup lang="ts">
import type { ApplySectionKind } from '~/types/apply';
import type { ApplyPageIconName } from '~/utils/apply/applyIcons';
import type { ApplyEntryStyle, ApplyTitleStyle } from '~/types/apply';

// The parts of the CV with their entries, in the order the user chose; `kinds` limits it to some, for a design with
// two columns (iOS CVSectionsBlock).
const props = withDefaults(defineProps<{ titleLook: ApplyTitleStyle; entryLook: ApplyEntryStyle; kinds?: ApplySectionKind[]; spacing?: number }>(), {
  kinds: () => APPLY_SECTION_KINDS,
  spacing: 20,
});

const ICONS: Record<ApplySectionKind, ApplyPageIconName> = { experience: 'briefcase', education: 'academicCap', certificates: 'trophy', projects: 'rocketLaunch' };

const { cv } = useApplyPage();
const sections = computed(() =>
  applyVisibleSections(cv.value)
    .filter((section) => props.kinds.includes(section.kind))
    .map((section) => ({ kind: section.kind, entries: section.entries.filter((entry) => entry.isVisible) })),
);
const isTimeline = computed(() => props.entryLook === 'timeline');
</script>

<template>
  <div v-if="sections.length" class="flex min-w-0 flex-col" :style="{ gap: `${spacing}px` }">
    <div v-for="section in sections" :key="section.kind" class="flex flex-col" :class="isTimeline ? 'gap-[8px]' : 'gap-[10px]'">
      <div data-page-block data-page-keep>
        <ApplyCvSectionTitle :title="APPLY_SECTION_NAMES[section.kind]" :look="titleLook" :icon="ICONS[section.kind]" />
      </div>
      <div class="flex flex-col" :class="isTimeline ? '' : 'gap-[10px]'">
        <ApplyPageBlock v-for="(entry, index) in section.entries" :key="entry.id" :block="{ kind: 'entry', id: entry.id }" :label="entry.title">
          <ApplyCvEntry :entry="entry" :look="entryLook" :is-last="index === section.entries.length - 1" />
        </ApplyPageBlock>
      </div>
    </div>
  </div>
</template>
