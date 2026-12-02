<script setup lang="ts">
import type { ApplyEntry, ApplyEntryStyle } from '~/types/apply';

// One line of experience or education, laid out in the style of the design (iOS CVEntryView).
const props = defineProps<{ entry: ApplyEntry; look: ApplyEntryStyle; isLast?: boolean }>();

const { draft, verified } = useApplyPage();
const hasTick = computed(() => applyMarksVerified(draft.value) && verified.value.has(props.entry.id));
</script>

<template>
  <div
    class="relative flex min-w-0"
    :class="[look === 'dateLeft' ? 'items-baseline gap-[12px]' : 'flex-col gap-[2px]', look === 'timeline' ? 'pl-[24px]' : '', look === 'timeline' && !isLast ? 'pb-[12px]' : '']"
  >
    <template v-if="look === 'timeline'">
      <!-- The line runs as long as the entry is, down to the next dot. -->
      <span v-if="!isLast" class="ap-bg-accent absolute bottom-0 left-[5.25px] top-[6px] w-[1.5px] opacity-25" />
      <span class="ap-bg-accent ap-ring-tint absolute left-[1.5px] top-[2px] size-[9px] rounded-full" />
    </template>
    <span translate="no" v-if="look === 'dateLeft'" class="ap-c-muted w-[84px] shrink-0 text-[8.5px] font-medium">{{ entry.period }}</span>
    <span translate="no" v-if="look === 'timeline' && entry.period" class="ap-f-mono ap-c-accent text-[8px] font-medium">{{ entry.period }}</span>
    <div class="flex min-w-0 flex-1 flex-col gap-[2px]">
      <div class="flex items-baseline gap-[8px]">
        <span class="ap-c-ink min-w-0 flex-1 break-words text-[10px] font-semibold">
          <span translate="no">{{ entry.title }}</span>
          <!-- Verified evidence: a small tick after the title, explained at the foot of the page. -->
          <template v-if="hasTick">
            <ApplyPageIcon name="checkBadge" :size="9.5" class="ap-c-accent ml-[1px] inline-block align-[-1.5px]" />
            <span class="sr-only">, {{ APPLY_VERIFIED_WORD }}</span>
          </template>
        </span>
        <span translate="no" v-if="look === 'dateRight' && entry.period" class="ap-c-accent shrink-0 whitespace-nowrap text-[8.5px] font-medium">{{ entry.period }}</span>
      </div>
      <span translate="no" v-if="look === 'stacked' && entry.period" class="ap-c-accent text-[8.5px] font-semibold">{{ entry.period }}</span>
      <span translate="no" v-if="entry.organisation" class="ap-c-muted break-words text-[9px] font-medium">{{ entry.organisation }}</span>
      <p translate="no" v-if="entry.description" class="ap-c-ink whitespace-pre-line break-words pt-[2px] text-[9px] leading-[1.42]">{{ entry.description }}</p>
    </div>
  </div>
</template>
