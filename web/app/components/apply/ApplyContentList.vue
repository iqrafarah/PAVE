<script setup lang="ts">
import type { ApplyEntry } from '~/types/apply';

// Everything from the vault that can go on the CV, per part, each to turn on or off, with why Ayla proposes that (iOS
// ApplicationContentList and ApplicationContentRow).
const studio = useApplicationStudio();

const sections = computed(() => (studio.draft.value?.cv.sections ?? []).filter((section) => section.entries.length > 0));
// Per row only when Ayla may see some evidence; when she may see none, one note says so for all.
const marksHidden = computed(() => studio.items.value.some((item) => item.aylaAllowedAt !== null));

function detail(entry: ApplyEntry) {
  return [entry.organisation, entry.period].filter(Boolean).join(' · ');
}

/** The reason belongs to the proposal; once the user turned it round, it no longer says why. */
function reason(entry: ApplyEntry) {
  const choice = studio.state.value.choices[entry.id];
  return choice && choice.isOn === entry.isVisible ? { text: applyReason(choice.reason), fits: choice.reason.kind === 'fits' && entry.isVisible } : null;
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <fieldset v-for="section in sections" :key="section.kind" class="flex min-w-0 flex-col gap-2">
      <legend :class="APPLY_SECTION_TITLE" class="mb-2">{{ APPLY_SECTION_NAMES[section.kind] }}</legend>
      <div :class="APPLY_CARD" class="divide-y divide-card-line overflow-hidden">
        <label
          v-for="entry in section.entries"
          :key="entry.id"
          class="flex cursor-pointer items-start gap-3 p-3.5 hover:bg-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand"
        >
          <input type="checkbox" class="mt-0.5 size-5 shrink-0 accent-brand" :checked="entry.isVisible" @change="studio.setVisible(entry.id, ($event.target as HTMLInputElement).checked)" />
          <span class="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span :class="entry.isVisible ? 'text-heading' : 'text-subtle'" class="break-words text-sm font-semibold">{{ entry.title }}</span>
            <span v-if="detail(entry)" class="break-words text-xs text-subtle">{{ detail(entry) }}</span>
            <span v-if="reason(entry)" :class="reason(entry)!.fits ? 'text-brand' : 'text-subtle'" class="text-xs font-medium">{{ reason(entry)!.text }}</span>
            <span v-if="marksHidden && entry.isVisible && studio.item(entry.sourceItemID)?.aylaAllowedAt === null" class="text-xs text-status-pending">{{ APPLY_AYLA_MAY_NOT_SEE }}</span>
            <VaultStatusBadge v-if="studio.item(entry.sourceItemID)" :status="studio.item(entry.sourceItemID)!.status" class="mt-0.5" />
          </span>
        </label>
      </div>
    </fieldset>
  </div>
</template>
