<script setup lang="ts">
import type { ApplyInvitation, ApplyPrepStep } from '~/types/apply';

// The demo invitation on Mijn sollicitatie: pick one of three moments, put it in your calendar, and get ready with a
// short list. Marked as a demo, since no real employer sent it (iOS ApplicationInvitationCard).
const props = defineProps<{ invitation: ApplyInvitation }>();

const STEPS: ApplyPrepStep[] = ['rereadVacancy', 'readAboutCompany', 'practise', 'questions', 'route'];

const studio = useApplicationStudio();
const titleId = useId();
const vacancy = computed(() => studio.draft.value!.vacancy);
const chosen = computed(() => (props.invitation.chosen === undefined ? null : fromSwiftDate(props.invitation.chosen)));

function toCalendar() {
  if (!chosen.value) return;
  const file = applyCalendarFile({ title: applyTalkCalendarTitle(vacancy.value), notes: APPLY_TALK_CALENDAR_NOTES, start: chosen.value, minutes: APPLY_TALK_MINUTES });
  applyDownload(file, 'kennismaking.ics', 'text/calendar');
}

onMounted(() => studio.readInvitation());
</script>

<template>
  <section :class="APPLY_CARD" class="flex flex-col gap-3.5 p-4" :aria-labelledby="titleId">
    <div class="flex items-center justify-between gap-2">
      <h2 :id="titleId" class="text-base font-semibold text-heading">{{ APPLY_INVITATION_TITLE }}</h2>
      <span class="inline-flex h-6 items-center rounded-md bg-status-pending-surface px-2 text-xs font-medium text-status-pending">{{ APPLY_DEMO }}</span>
    </div>

    <template v-if="chosen">
      <p class="text-sm font-medium text-heading">{{ applyTalkPlanned(chosen) }}</p>
      <button type="button" :class="APPLY_SECONDARY_BUTTON" class="self-start" @click="toCalendar">{{ APPLY_TO_CALENDAR }}</button>
      <fieldset class="flex flex-col gap-1">
        <legend class="mb-1 flex w-full items-center justify-between text-sm font-semibold text-heading">
          {{ APPLY_PREP_TITLE }}
          <span class="text-xs font-medium tabular-nums text-subtle">{{ applyPrepCount(invitation.done.length, STEPS.length) }}</span>
        </legend>
        <label v-for="step in STEPS" :key="step" class="flex min-h-10 cursor-pointer items-center gap-3 rounded-field px-1 hover:bg-surface has-focus-visible:outline-2 has-focus-visible:outline-brand">
          <input
            type="checkbox"
            class="size-4.5 shrink-0 accent-brand"
            :checked="invitation.done.includes(step)"
            @change="studio.setPrep(step, ($event.target as HTMLInputElement).checked)"
          />
          <span :class="invitation.done.includes(step) ? 'text-subtle line-through' : 'text-heading'" class="text-sm">{{ applyPrep(step, vacancy) }}</span>
        </label>
      </fieldset>
    </template>
    <template v-else>
      <p class="text-sm text-heading">{{ applyInvitationText(vacancy) }}</p>
      <ul class="flex flex-col gap-2">
        <li v-for="slot in invitation.slots" :key="slot">
          <button
            type="button"
            class="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-surface px-3 text-left text-sm font-medium text-heading hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="studio.chooseSlot(slot)"
          >
            {{ applySlot(fromSwiftDate(slot)) }}
            <PaveAssetIcon name="IconChevronRightSolid" class="size-4.5 text-brand" />
          </button>
        </li>
      </ul>
    </template>
    <p class="text-xs text-subtle">{{ APPLY_INVITATION_DEMO_NOTE }}</p>
  </section>
</template>
