<script setup lang="ts">
import type { VacancyTask } from '~/types/ayla';

// What you can do with a vacancy (iOS VacancyActions): ask what you miss, apply, practise the interview, or pick it
// to compare. On the Vacatures page comparing is left out, as on iOS: it works in the chat, with the list beside it.
defineProps<{
  showsCompare?: boolean;
  // Picked to compare.
  isChosen?: boolean;
  // False when three others are picked already.
  canChoose?: boolean;
}>();

const emit = defineEmits<{
  task: [task: Exclude<VacancyTask, 'compare'>];
  toggleCompare: [];
}>();

const plain =
  'flex min-h-11 items-center justify-center gap-2 rounded-full border border-card-line bg-white px-3 text-sm font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50';
const filled =
  'flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-3 text-sm font-semibold text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <div class="grid grid-cols-2 gap-2">
    <button type="button" :class="[filled, showsCompare ? 'order-2' : 'col-span-2']" @click="emit('task', 'prepare')">
      <PaveAssetIcon name="IconDocumentTextSolid" class="size-4" />
      {{ VACANCY_ACTION_PREPARE }}
    </button>
    <button type="button" :class="[plain, showsCompare ? 'order-1' : '']" @click="emit('task', 'gaps')">
      <PaveAssetIcon name="IconPlus" class="size-2.5 text-brand" />
      {{ VACANCY_ACTION_GAPS }}
    </button>
    <button type="button" :class="[plain, showsCompare ? 'order-3' : '']" @click="emit('task', 'interview')">
      <PaveAssetIcon name="IconChatBubbleLeftEllipsisSolid" class="size-4 text-brand" />
      {{ VACANCY_ACTION_PRACTICE }}
    </button>
    <button
      v-if="showsCompare"
      type="button"
      :class="[isChosen ? filled : plain, 'order-4']"
      :aria-pressed="isChosen"
      :disabled="!isChosen && canChoose === false"
      :title="!isChosen && canChoose === false ? VACANCY_COMPARE_FULL : undefined"
      @click="emit('toggleCompare')"
    >
      <PaveAssetIcon :name="isChosen ? 'IconCheckBadgeSolid' : 'IconArrowsRightLeftSolid'" :class="isChosen ? '' : 'text-brand'" class="size-4" />
      {{ isChosen ? VACANCY_ACTION_COMPARE_CHOSEN : VACANCY_ACTION_COMPARE }}
    </button>
  </div>
</template>
