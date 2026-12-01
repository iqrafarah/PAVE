<script setup lang="ts">
import type { ApplyTimelineEvent } from '~/types/apply';
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// Mijn sollicitatie › Tijdlijn: what is ahead (the talk, the deadline) and what happened (the status you set, the
// invitation), on one line down the card (iOS ApplicationTimelineView).
const props = defineProps<{ events: ApplyTimelineEvent[] }>();

const SHORT_COUNT = 5;
const ICONS: Record<ApplyTimelineEvent['what']['kind'], PaveAssetIconName> = {
  status: 'IconCheckBadgeSolid',
  invited: 'IconCalendarDaysSolid',
  talk: 'IconChatBubbleLeftEllipsisSolid',
  deadline: 'IconClockSolid',
  shared: 'IconArrowUpTraySolid',
  looked: 'IconEyeSolid',
  stoppedSharing: 'IconXMark',
};

const showsAll = ref(false);
const titleId = useId();
const shown = computed(() => (showsAll.value ? props.events : props.events.slice(0, SHORT_COUNT)));
</script>

<template>
  <section class="flex flex-col gap-2.5" :aria-labelledby="titleId">
    <h2 :id="titleId" :class="APPLY_SECTION_TITLE">{{ APPLY_TIMELINE }}</h2>
    <div :class="APPLY_CARD" class="p-4">
      <ol class="flex flex-col">
        <li v-for="(event, index) in shown" :key="event.id" class="flex gap-3">
          <span class="flex flex-col items-center" aria-hidden="true">
            <span :class="event.isAhead ? 'bg-brand text-white' : 'bg-tint text-brand'" class="flex size-7 shrink-0 items-center justify-center rounded-full">
              <PaveAssetIcon :name="ICONS[event.what.kind]" class="size-3.5" />
            </span>
            <span v-if="index < shown.length - 1" class="my-1 w-px flex-1 bg-card-line" />
          </span>
          <span class="flex min-w-0 flex-col gap-0.5" :class="index < shown.length - 1 ? 'pb-4' : ''">
            <span v-if="event.isAhead" class="text-xs font-semibold text-brand">{{ APPLY_TIMELINE_AHEAD }}</span>
            <span class="text-sm font-medium text-heading">{{ applyTimelineLine(event.what) }}</span>
            <span class="text-xs text-subtle">{{ applyTimelineDate(event.date, event.isAhead) }}</span>
          </span>
        </li>
      </ol>
      <button v-if="events.length > SHORT_COUNT" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2 mt-2" :aria-expanded="showsAll" @click="showsAll = !showsAll">
        {{ showsAll ? APPLY_SHOW_LESS : applyTimelineAll(events.length) }}
      </button>
    </div>
  </section>
</template>
