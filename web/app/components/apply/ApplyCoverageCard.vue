<script setup lang="ts">
import type { ApplyRequirement } from '~/types/apply';

// What the vacancy asks for, against the CV as it is now: one line that says how much of it the CV shows, and on a
// click every requirement with where it stands. Evidence that is in the vault but off can be turned on here (iOS
// ApplicationCoverageCard and ApplicationCoverageRow).
const studio = useApplicationStudio();
const isOpen = ref(false);
const listId = useId();

const requirements = computed(() => studio.requirements.value);
const summary = computed(() =>
  applyAskedSummary(
    requirements.value.filter((requirement) => requirement.isCovered).length,
    requirements.value.length,
    requirements.value.filter((requirement) => requirement.state.kind === 'available').length,
  ),
);

function dot(requirement: ApplyRequirement) {
  if (requirement.state.kind === 'shown') return 'border-brand bg-brand';
  return requirement.state.kind === 'missing' ? 'border-subtle' : 'border-warning bg-warning';
}

function available(requirement: ApplyRequirement) {
  return requirement.state.kind === 'available' ? (requirement.state.entryIds[0] ?? null) : null;
}
</script>

<template>
  <section v-if="requirements.length" :class="APPLY_CARD" class="overflow-hidden">
    <button
      type="button"
      :aria-expanded="isOpen"
      :aria-controls="listId"
      class="flex w-full items-center gap-3 p-4 text-left hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
      @click="isOpen = !isOpen"
    >
      <span class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="text-sm font-semibold text-heading">{{ APPLY_ASKED }}</span>
        <span class="text-xs text-subtle">{{ summary }}</span>
      </span>
      <PaveAssetIcon name="IconChevronDown" :class="isOpen ? 'rotate-180' : ''" class="size-3.5 shrink-0 text-brand" />
    </button>
    <ul v-if="isOpen" :id="listId" class="divide-y divide-card-line border-t border-card-line">
      <li v-for="requirement in requirements" :key="requirement.skill" class="flex items-start gap-3 p-4">
        <span :class="dot(requirement)" class="mt-1 size-2.5 shrink-0 rounded-full border-[1.5px]" aria-hidden="true" />
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="break-words text-sm font-semibold text-heading">{{ requirement.skill }}</span>
          <span v-if="requirement.text && requirement.text.toLowerCase() !== requirement.skill.toLowerCase()" class="break-words text-xs text-subtle">{{ requirement.text }}</span>
          <span class="break-words text-xs font-medium text-subtle">{{ applyCoverage(requirement.state) }}</span>
        </span>
        <button
          v-if="available(requirement)"
          type="button"
          class="min-h-9 shrink-0 rounded-full bg-tint px-3 text-xs font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          :aria-label="`${APPLY_TURN_ON}: ${requirement.skill}`"
          @click="studio.setVisible(available(requirement)!, true)"
        >
          {{ APPLY_TURN_ON }}
        </button>
      </li>
    </ul>
  </section>
</template>
