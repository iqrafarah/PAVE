<script setup lang="ts">
import type { RequirementLink } from '~/types/ayla';

// The skills on a vacancy card (iOS VacancySkillChips): what fits with a check, what you miss with a plus.
const props = defineProps<{
  matches: RequirementLink[];
  gaps: RequirementLink[];
}>();

const SHOWN = 4;
const chips = computed(() =>
  [
    ...props.matches.map((link) => ({ skill: link.skill, isGap: false })),
    ...props.gaps.map((link) => ({ skill: link.skill, isGap: true })),
  ].slice(0, SHOWN),
);
const more = computed(() => props.matches.length + props.gaps.length - chips.value.length);
</script>

<template>
  <span class="flex flex-wrap gap-1.5">
    <span
      v-for="chip in chips"
      :key="`${chip.isGap}-${chip.skill}`"
      translate="no"
      :class="chip.isGap ? 'border border-line bg-white text-subtle' : 'bg-tint text-brand'"
      class="inline-flex min-h-6.5 items-center gap-1 rounded-full px-2.5 text-xs font-medium"
    >
      <PaveAssetIcon :name="chip.isGap ? 'IconPlus' : 'IconCheck'" :class="chip.isGap ? 'size-2 mx-0.5' : 'size-3'" />
      <span class="sr-only">{{ chip.isGap ? `${VACANCY_MISSING}:` : `${VACANCY_FITS}:` }}</span>
      {{ chip.skill }}
    </span>
    <span v-if="more > 0" class="inline-flex min-h-6.5 items-center px-1 text-xs font-medium text-subtle">+{{ more }}</span>
  </span>
</template>
