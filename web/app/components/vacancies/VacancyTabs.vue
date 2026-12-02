<script setup lang="ts">
import type { VacancyTab } from '~/utils/vacancies/vacancy';

// Gevonden, Bewaard and Sollicitaties (iOS VacancyTabs): a tinted track with the chosen one on a white pill.
const props = defineProps<{
  found: number;
  saved: number;
  applications: number;
}>();

const tab = defineModel<VacancyTab>({ required: true });

const tabs = computed(() => [
  { id: 'found' as const, title: VACANCY_TAB_FOUND, count: props.found },
  { id: 'saved' as const, title: VACANCY_TAB_SAVED, count: props.saved },
  { id: 'applications' as const, title: VACANCY_TAB_APPLICATIONS, count: props.applications },
]);
const buttons = useTemplateRef<HTMLButtonElement[]>('buttonsRef');

/** Arrow keys move between the tabs, as in a tab list. */
function move(offset: number) {
  const index = tabs.value.findIndex((entry) => entry.id === tab.value);
  const next = (index + offset + tabs.value.length) % tabs.value.length;
  tab.value = tabs.value[next]?.id ?? 'found';
  buttons.value?.[next]?.focus();
}
</script>

<template>
  <div role="tablist" :aria-label="VACANCIES_TITLE" class="flex gap-1 rounded-full bg-tint p-1">
    <button
      v-for="entry in tabs"
      :id="`vacancy-tab-${entry.id}`"
      :key="entry.id"
      ref="buttonsRef"
      type="button"
      role="tab"
      :aria-selected="tab === entry.id"
      :aria-label="vacancyTabLabel(entry.title, entry.count)"
      aria-controls="vacancy-tab-panel"
      :tabindex="tab === entry.id ? 0 : -1"
      :class="tab === entry.id ? 'bg-white text-heading' : 'text-subtle hover:text-heading'"
      class="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none"
      @click="tab = entry.id"
      @keydown.right.prevent="move(1)"
      @keydown.left.prevent="move(-1)"
    >
      {{ entry.title }}
      <span v-if="entry.count > 0" :class="tab === entry.id ? 'text-brand' : ''" class="tabular-nums">{{ entry.count }}</span>
    </button>
  </div>
</template>
