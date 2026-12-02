<script setup lang="ts">
import type { ApplyPageIconName } from '~/utils/apply/applyIcons';
import type { ApplyTitleStyle } from '~/types/apply';

// The skills with their title: pills in the design's colour, white pills on a soft surface, outlined, or a quiet list
// (iOS CVSkillsView).
const props = defineProps<{ look: 'pills' | 'soft' | 'outline' | 'list'; titleLook: ApplyTitleStyle; icon?: ApplyPageIconName; onDark?: boolean; gap?: number }>();

const { cv } = useApplyPage();

const pill = computed(() => {
  if (props.onDark) return { color: '#fff', background: 'rgb(255 255 255 / 0.14)' };
  if (props.look === 'pills') return { color: 'var(--ap-accent)', background: 'var(--ap-tint)' };
  if (props.look === 'soft') return { color: 'var(--ap-ink)', background: '#fff' };
  return { color: 'var(--ap-accent)', boxShadow: 'inset 0 0 0 0.8px color-mix(in srgb, var(--ap-accent) 50%, transparent)' };
});
</script>

<template>
  <ApplyPageBlock v-if="cv.skills.length" :block="{ kind: 'skills' }" :label="APPLY_SKILLS_HEADING" :on-dark="onDark">
    <div class="flex flex-col" :style="{ gap: `${gap ?? 10}px` }">
      <ApplyCvSectionTitle :title="APPLY_SKILLS_HEADING" :look="titleLook" :icon="icon" :on-dark="onDark" />
      <p translate="no" v-if="look === 'list'" class="break-words text-[9px] leading-[1.45]" :class="onDark ? 'text-white' : 'ap-c-ink'">{{ cv.skills.join('  ·  ') }}</p>
      <ul v-else class="flex flex-wrap gap-[5px]">
        <li translate="no" v-for="skill in cv.skills" :key="skill" class="max-w-full break-words rounded-full px-[8px] py-[3.5px] text-[8.5px] font-medium" :style="pill">{{ skill }}</li>
      </ul>
    </div>
  </ApplyPageBlock>
</template>
