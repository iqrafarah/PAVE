<script setup lang="ts">
import type { ProfileShare } from '~/types/share';

// iOS ShareReportSheet, "Wie keek er": every look at what you shared in the last 30 days, newest first and per day:
// who, what they saw, viewed or downloaded, and when. What is still visible stops in one click, right next to it.
defineEmits<{ back: []; open: [shareId: string] }>();

const sharing = useSharing();
const stopping = ref<ProfileShare | null>(null);
const confirmSheet = useTemplateRef('confirm');

const days = computed(() => shareTimeline(sharing.state.value.shares));
const report = computed(() => shareReport(sharing.state.value.shares));
const figures = computed(() => [
  { value: sharing.live.value.length, label: SHARE_REPORT_ACTIVE },
  { value: report.value.views, label: SHARE_REPORT_VIEWS },
  { value: report.value.downloads, label: SHARE_REPORT_DOWNLOADS },
]);

async function askToStop(share: ProfileShare) {
  stopping.value = share;
  await nextTick();
  confirmSheet.value?.open();
}

function stop() {
  if (stopping.value) sharing.revoke(stopping.value);
}
</script>

<template>
  <article class="flex min-h-full flex-col">
    <SharePaneHeader :title="SHARE_REPORT" :subtitle="SHARE_REPORT_INTRO" @back="$emit('back')" />
    <div class="mx-auto flex w-full max-w-170 flex-col gap-5 p-6 max-sm:p-4">
      <p v-if="sharing.state.value.problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
        {{ sharing.state.value.problem }}
      </p>
      <dl class="grid grid-cols-3 gap-2.5">
        <div v-for="figure in figures" :key="figure.label" class="flex flex-col-reverse gap-0.5 rounded-2xl border border-card-line bg-white p-3.5">
          <dt class="truncate text-xs text-subtle">{{ figure.label }}</dt>
          <dd class="font-heading text-xl font-semibold tabular-nums text-brand">{{ figure.value }}</dd>
        </div>
      </dl>

      <ShareEmptyState v-if="!days.length" src="/images/share/eye.svg" :title="SHARE_REPORT_EMPTY_TITLE" :message="SHARE_REPORT_EMPTY" class="py-8" />
      <SharePanel v-for="day in days" :key="day.start" :title="shareReportDay(day.start)">
        <button
          v-for="entry in day.entries"
          :key="entry.look.id"
          type="button"
          class="flex w-full items-start gap-3 px-3 py-3 text-left hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          @click="$emit('open', entry.share.id)"
        >
          <ShareTileIcon :src="SHARE_TEMPLATE_ICONS[entry.share.template]" :is-muted="!isShareLive(entry.share)" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="text-sm font-semibold text-heading">{{ entry.who }}</span>
            <span class="text-xs text-subtle">{{ SHARE_REPORT_WHAT(entry.look.action === 'download', entry.share.title) }}</span>
            <span v-if="entry.namedThemselves" class="text-xs text-subtle">{{ SHARE_REPORT_SAID(shareRecipient(entry.share)) }}</span>
          </span>
          <time :datetime="entry.look.date" class="shrink-0 text-xs tabular-nums text-subtle">{{ SHARE_REPORT_TIME(entry.look.date) }}</time>
        </button>
      </SharePanel>

      <SharePanel v-if="sharing.live.value.length" :title="SHARE_REPORT_STILL_VISIBLE">
        <div v-for="share in sharing.live.value" :key="share.id" class="flex items-center gap-3 px-3 py-3">
          <ShareTileIcon :src="SHARE_TEMPLATE_ICONS[share.template]" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="text-sm font-semibold text-heading">{{ shareRecipient(share) }}</span>
            <span class="text-xs text-subtle">{{ SHARE_REPORT_UNTIL(share.expiresAt, share.looks.length) }}</span>
          </span>
          <button
            type="button"
            :aria-label="SHARE_REPORT_STOP_LABEL(shareRecipient(share))"
            :disabled="sharing.state.value.busyShareId !== null"
            class="min-h-10 shrink-0 rounded-full border border-card-line bg-white px-3.5 text-sm font-medium text-danger hover:bg-status-rejected-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
            @click="askToStop(share)"
          >
            {{ SHARE_REPORT_STOP }}
          </button>
        </div>
      </SharePanel>
    </div>

    <LayoutConfirmSheet
      ref="confirm"
      :title="SHARE_REPORT_STOP_QUESTION"
      :message="stopping ? SHARE_REPORT_STOP_HINT(shareRecipient(stopping)) : undefined"
      :confirm-label="SHARE_STOP"
      @confirm="stop"
    />
  </article>
</template>
