<script setup lang="ts">
import type { RequirementLink } from '~/types/ayla';

// What fits, or what you still miss, as one group (iOS VacancyFitGroup): each skill with the line of the vacancy it
// comes from, so you can check it. A missing skill asks Ayla how to get it.
defineProps<{
  links: RequirementLink[];
  isGap: boolean;
  canAsk?: boolean;
}>();

const emit = defineEmits<{
  ask: [skill: string];
}>();
</script>

<template>
  <ul :class="isGap ? 'border border-card-line bg-white' : 'bg-tint'" class="flex flex-col gap-1 rounded-2xl py-1.5">
    <li v-for="link in links" :key="link.skill">
      <component
        :is="isGap && canAsk ? 'button' : 'div'"
        :type="isGap && canAsk ? 'button' : undefined"
        :class="isGap && canAsk ? 'hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand' : ''"
        class="flex min-h-11 w-full items-start gap-3 rounded-xl px-3.5 py-2 text-left"
        @click="isGap && canAsk && emit('ask', link.skill)"
      >
        <span
          :class="isGap ? 'bg-tint text-subtle' : 'bg-brand text-white'"
          class="mt-0.5 flex size-5.5 shrink-0 items-center justify-center rounded-full"
        >
          <PaveAssetIcon :name="isGap ? 'IconPlus' : 'IconCheck'" :class="isGap ? 'size-2' : 'size-3'" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span translate="no" class="text-sm font-semibold text-heading">{{ link.skill }}</span>
          <span translate="no" class="text-xs text-subtle">“{{ link.requirement }}”</span>
        </span>
        <template v-if="isGap && canAsk">
          <PaveAssetIcon name="IconArrowRight" class="mt-1.5 size-3.25 text-brand" />
          <span class="sr-only">{{ VACANCY_GAP_ASK_HINT }}</span>
        </template>
      </component>
    </li>
  </ul>
</template>
