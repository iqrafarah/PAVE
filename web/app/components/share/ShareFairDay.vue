<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';
import type { FairApplication } from '~/types/share';

// iOS FairDayView, "Mijn beursdag": invitations to answer first, then where you left your card. Scanning a stand is
// done with the iPhone; what you left there shows here too, and you can answer an invitation here.
defineEmits<{ back: [] }>();

const POLL_MS = 10_000;

const sharing = useSharing();
const vacancyChat = useVacancyChat();
const problem = ref<string | null>(null);
let poll: ReturnType<typeof setInterval> | undefined;

const applications = computed(() => sharing.state.value.fairApplications ?? []);
const invitations = computed(() => applications.value.filter((application) => application.status === 'invited'));

// While you are at the fair, an invitation shows up here without reloading.
onMounted(() => {
  poll = setInterval(() => sharing.loadFairApplications(), POLL_MS);
});
onBeforeUnmount(() => clearInterval(poll));

/** "Oefen met Ayla" after Ik kom: a practice interview for that vacancy, in a new chat (iOS FairDayView). */
function practise(application: FairApplication) {
  const vacancy: Vacancy = { id: application.vacancyId, title: application.vacancyTitle, company: application.employerName, source: 'web', matches: [], skillGap: [] };
  void vacancyChat.runTask('interview', [vacancy]);
}

async function answer(application: FairApplication, accepted: boolean) {
  problem.value = null;
  if (!(await sharing.answer(application.id, accepted))) problem.value = FAIR_ANSWER_FAILED;
}

function icsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function icsText(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/[,;]/g, (match) => `\\${match}`)
    .replace(/\n/g, '\\n');
}

/** An .ics file of the talk (an hour), which every calendar app opens. */
function calendarFile(application: FairApplication) {
  if (!application.invitedFor) return null;
  const start = new Date(application.invitedFor);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PAVE//Profiel//NL',
    'BEGIN:VEVENT',
    `UID:${application.id}@pave`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(FAIR_CALENDAR_TITLE(application.employerName))}`,
    `DESCRIPTION:${icsText(`${application.vacancyTitle}. ${FAIR_CALENDAR_NOTES}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}

const secondaryButton =
  'flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-field bg-field-line px-3 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const primaryButton =
  'flex min-h-10 flex-1 items-center justify-center rounded-field bg-brand px-3 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <article class="flex min-h-full flex-col">
    <SharePaneHeader :title="SHARE_FAIR_DAY" :subtitle="SHARE_FAIR_TODAY()" @back="$emit('back')" />
    <div class="mx-auto flex w-full max-w-160 flex-col gap-5 p-6 max-sm:p-4">
      <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>

      <SharePanel v-if="invitations.length" :title="SHARE_FAIR_INVITATIONS">
        <div v-for="application in invitations" :key="application.id" class="flex flex-col gap-2.5 p-3">
          <div class="flex items-start gap-3">
            <ShareTileIcon name="IconCalendarDaysSolid" />
            <div class="flex min-w-0 flex-col gap-0.5">
              <p class="text-sm font-semibold text-heading">{{ FAIR_INVITED_FOR(application.vacancyTitle) }}</p>
              <p class="text-xs text-subtle">{{ application.employerName }}</p>
              <p v-if="application.invitedFor" class="text-sm font-medium text-brand">{{ fairSlot(application.invitedFor) }}</p>
            </div>
          </div>
          <p v-if="application.invitationMessage" class="text-xs text-subtle">“{{ application.invitationMessage }}”</p>
          <div v-if="application.answer === null" class="flex gap-2">
            <button type="button" :class="secondaryButton" @click="answer(application, false)">{{ FAIR_DECLINE }}</button>
            <button type="button" :class="primaryButton" @click="answer(application, true)">{{ FAIR_ACCEPT }}</button>
          </div>
          <template v-else-if="application.answer === 'accepted'">
            <p class="text-xs font-medium text-brand">{{ FAIR_ACCEPTED }}</p>
            <a
              v-if="calendarFile(application)"
              :href="calendarFile(application)!"
              :download="`${FAIR_CALENDAR_TITLE(application.employerName)}.ics`"
              :class="secondaryButton"
            >
              <PaveAssetIcon name="IconCalendarDaysSolid" class="size-4" />
              {{ FAIR_TO_CALENDAR }}
            </a>
            <button type="button" :class="secondaryButton" @click="practise(application)">
              <PaveAssetIcon name="IconChatBubbleLeftEllipsisSolid" class="size-4" />
              {{ FAIR_PRACTISE }}
            </button>
          </template>
          <p v-else class="text-xs font-medium text-subtle">{{ FAIR_DECLINED }}</p>
        </div>
      </SharePanel>

      <SharePanel v-if="applications.length" :title="SHARE_FAIR_LEFT">
        <NuxtLink
          v-for="application in applications"
          :key="application.id"
          :to="`/werkgever/${application.employerSlug}`"
          :aria-label="`${application.vacancyTitle}, ${SHARE_FAIR_OPEN_EMPLOYER(application.employerName)}`"
          class="flex items-center gap-3 px-3 py-3 hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          <ShareTileIcon name="IconBriefcaseSolid" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="line-clamp-2 text-sm font-semibold text-heading">{{ application.vacancyTitle }}</span>
            <span class="text-xs text-subtle">{{ application.employerName }} · {{ SHARE_FAIR_LEFT_ON(application.createdAt) }}</span>
            <span :class="application.status === 'invited' && !application.answer ? 'text-brand' : 'text-subtle'" class="text-xs font-medium">
              {{ shareFairStatus(application) }}
            </span>
            <span v-if="application.card.profileCode" class="text-xs text-subtle">{{ SHARE_FAIR_WITH_PROFILE }}</span>
          </span>
          <PaveAssetIcon name="IconChevronRightSolid" class="size-4.5 shrink-0 text-subtle" />
        </NuxtLink>
      </SharePanel>

      <div v-if="!applications.length" class="flex flex-col items-center gap-4 py-8">
        <ShareEmptyState name="IconQrcode" :title="SHARE_FAIR_EMPTY" :message="SHARE_FAIR_EMPTY_HINT" />
        <NuxtLink
          to="/beurs"
          class="flex min-h-10 items-center rounded-field bg-field-line px-4 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {{ SHARE_FAIR_TO_FAIR }}
        </NuxtLink>
      </div>
    </div>
  </article>
</template>
