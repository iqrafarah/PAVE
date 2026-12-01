<script setup lang="ts">
import type { CalendarMoment } from '~/utils/ayla/aylaActions';

// An appointment Ayla put ready (iOS opens the calendar sheet; the web cannot write to a calendar): the moment, and a
// calendar file to open in your own calendar. Nothing is saved anywhere before you do that yourself.
const props = defineProps<{
  title: string;
  moment: CalendarMoment;
}>();

const titleId = useId();
const when = computed(() => calendarMomentText(props.moment));

function download() {
  const file = new Blob([buildCalendarFile(props.title, props.moment, crypto.randomUUID())], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = calendarFileName(props.title);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <section :aria-labelledby="titleId" class="flex flex-col gap-3 rounded-2xl border border-card-line bg-white p-4">
    <header class="flex items-center gap-2.5">
      <AylaSlashIcon :blocks="4" class="h-4 w-2.5 shrink-0" />
      <h2 :id="titleId" class="text-sm font-semibold text-heading">{{ AYLA_CALENDAR_TITLE }}</h2>
    </header>
    <div class="rounded-xl bg-tint p-3">
      <p translate="no" class="break-words text-sm font-medium text-heading">{{ title }}</p>
      <p class="mt-0.5 text-sm text-subtle">
        {{ when }}<template v-if="moment.repeats"> · {{ AYLA_CALENDAR_REPEATS[moment.repeats] }}</template>
      </p>
    </div>
    <button
      type="button"
      class="flex min-h-11 items-center justify-center gap-2 rounded-pill bg-brand px-4 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      @click="download"
    >
      <PaveAssetIcon name="IconArrowDown" class="size-4" />
      {{ AYLA_CALENDAR_DOWNLOAD }}
    </button>
    <p class="text-xs text-subtle">{{ AYLA_CALENDAR_HINT }}</p>
  </section>
</template>
