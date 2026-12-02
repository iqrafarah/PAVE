<script setup lang="ts">
import type { CompassResult } from '~/utils/vacancies/skillCompass';

// On the Vacatures page: "Wat werkgevers vragen" in one line, opening it (iOS SkillCompassCard).
const props = defineProps<{
  compass: CompassResult;
}>();

const emit = defineEmits<{
  open: [];
}>();

const hint = computed(() => {
  const next = props.compass.missing[0];
  return next ? compassCardHint(next.name, next.vacancies.length, props.compass.vacancyCount) : COMPASS_CARD_ALL_SET;
});
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center gap-3 rounded-2xl border border-card-line bg-white p-3.5 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    @click="emit('open')"
  >
    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">
      <PaveAssetIcon name="IconMagnifyingGlassSolid" class="size-4.5" />
    </span>
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="text-base font-semibold text-heading">{{ COMPASS_TITLE }}</span>
      <span class="text-xs text-subtle">{{ hint }}</span>
    </span>
    <PaveAssetIcon name="IconChevronRightSolid" class="size-3.5 text-subtle" />
  </button>
</template>
