<script setup lang="ts">
// Status, deadline and note of an application, all kept by hand (iOS ApplicationHubStatus). PAVE sends nothing to the
// company.
const studio = useApplicationStudio();
const ids = { status: useId(), deadline: useId(), note: useId(), hint: useId() };

const tracking = computed(() => studio.tracking.value);
const vacancy = computed(() => studio.draft.value?.vacancy);
const deadline = computed(() => (tracking.value?.deadline === undefined ? null : fromSwiftDate(tracking.value.deadline)));
/** The value of the date field: the day in this time zone, as `YYYY-MM-DD`. */
const deadlineValue = computed(() => {
  const date = deadline.value;
  if (!date) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
});
const distance = computed(() => (studio.draft.value ? applyOpenDeadline(studio.draft.value, new Date()) : null));
/** A closing date read from the vacancy text, offered while no deadline is set. */
const suggested = computed(() => {
  const summary = vacancy.value?.summary;
  return !deadline.value && summary ? applyFindDeadline(summary, new Date()) : null;
});

function setDeadline(event: Event) {
  const [year, month, day] = (event.target as HTMLInputElement).value.split('-').map(Number);
  // Noon, so the day stays the same in every time zone the draft is opened in.
  studio.setDeadline(year && month && day ? new Date(year, month - 1, day, 12) : null);
}

function toCalendar() {
  if (!deadline.value || !vacancy.value) return;
  const file = applyCalendarFile({ title: applyCalendarTitle(vacancy.value), notes: APPLY_CALENDAR_NOTES, start: deadline.value });
  applyDownload(file, 'deadline-sollicitatie.ics', 'text/calendar');
}
</script>

<template>
  <section v-if="tracking" :class="APPLY_CARD" class="flex flex-col gap-4 p-4">
    <div class="flex flex-col gap-2">
      <h2 :id="ids.status" class="text-sm font-semibold text-heading">{{ APPLY_STATUS_LABEL }}</h2>
      <div role="radiogroup" :aria-labelledby="ids.status" :aria-describedby="ids.hint" class="flex flex-wrap gap-2">
        <button
          v-for="status in APPLY_STATUS_ORDER"
          :key="status"
          type="button"
          role="radio"
          :aria-checked="tracking.status === status"
          :class="applyChip(tracking.status === status)"
          @click="studio.setStatus(status)"
        >
          {{ APPLY_STATUS_NAMES[status] }}
        </button>
      </div>
      <p :id="ids.hint" class="text-xs text-subtle">{{ APPLY_STATUS_HINT }}</p>
    </div>

    <hr class="border-card-line" />

    <div class="flex flex-col gap-2">
      <label :for="ids.deadline" class="text-sm font-semibold text-heading">{{ APPLY_DEADLINE }}</label>
      <div class="flex flex-wrap items-center gap-2">
        <input :id="ids.deadline" type="date" :value="deadlineValue" :class="APPLY_FIELD" class="h-11 max-w-48" @change="setDeadline" />
        <button v-if="deadline" type="button" :class="APPLY_LINK_BUTTON" @click="studio.setDeadline(null)">{{ APPLY_DEADLINE_CLEAR }}</button>
        <button v-if="deadline" type="button" :class="APPLY_LINK_BUTTON" @click="toCalendar">{{ APPLY_TO_CALENDAR }}</button>
      </div>
      <p v-if="distance" :class="applyDeadlineIsUrgent(distance) ? 'text-status-rejected' : 'text-subtle'" class="text-xs font-medium">{{ applyDeadlineText(distance) }}</p>
      <div v-if="suggested" class="flex flex-col items-start gap-1.5 rounded-xl bg-tint p-3">
        <p class="text-sm font-semibold text-heading">{{ APPLY_FOUND_DEADLINE }}</p>
        <p class="text-xs text-subtle">“{{ suggested.quote }}”</p>
        <button type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" @click="studio.setDeadline(suggested.date)">{{ applyUseDeadline(suggested.date) }}</button>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <label :for="ids.note" class="text-sm font-semibold text-heading">{{ APPLY_NOTE }}</label>
      <textarea
        :id="ids.note"
        :value="tracking.note"
        rows="3"
        maxlength="1000"
        :placeholder="APPLY_NOTE_PROMPT"
        :class="APPLY_FIELD"
        class="resize-y py-2.5"
        @input="studio.setNote(($event.target as HTMLTextAreaElement).value)"
        @blur="studio.settle()"
      />
    </div>
  </section>
</template>
