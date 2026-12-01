<script setup lang="ts">
import type { ApplyDocument } from '~/types/apply';
import type { Vacancy } from '~/types/ayla';
import type { ShareStart } from '~/types/share';

// An application that was made before (iOS ApplicationHubView): where it stands, your CV and letter to go on with, and
// next to it keeping track, the timeline, the vacancy and what to do next. The status is kept by hand.
const emit = defineEmits<{ edit: [document: ApplyDocument] }>();

const INVITATION_CHECK_MS = 15_000;

const studio = useApplicationStudio();
const account = useAccount();
const sharing = useSharing();
const vacancyChat = useVacancyChat();
const isSharing = ref(false);
const shareStart = ref<ShareStart>({ kind: 'profile' });
const asksSent = useTemplateRef<{ open: () => void }>('asksSentRef');
const now = ref(new Date());
const showsWholeVacancy = ref(false);
const ids = { documents: useId(), vacancy: useId(), next: useId(), practice: useId(), share: useId() };
let timer: ReturnType<typeof setInterval> | null = null;

const draft = computed(() => studio.state.value.shown);
const vacancy = computed(() => draft.value?.vacancy);
const tracking = computed(() => studio.tracking.value);
const distance = computed(() => (draft.value ? applyOpenDeadline(draft.value, now.value) : null));
const invitation = computed(() => (tracking.value ? applyArrivedInvitation(tracking.value, now.value) : null));
const events = computed(() => (tracking.value ? applyTimeline(tracking.value, now.value, shares.value) : []));
const reports = computed(() => [...(draft.value?.practice ?? [])].reverse());
const summary = computed(() => vacancy.value?.summary ?? '');
const open = computed(() => studio.openRequirements.value);
/** What was shared for this application, newest first; a share taken back keeps nothing, so it drops out (iOS). */
const shares = computed(() => (vacancy.value ? sharing.state.value.shares.filter((share) => share.content.vacancyID === vacancy.value?.id) : []));
const liveShare = computed(() => shares.value.find((share) => isShareLive(share)) ?? null);
const canShare = computed(() => sharing.state.value.status === 'ready');

function share() {
  if (!vacancy.value) return;
  studio.settle();
  // The letter goes along only when it says something (iOS: from Mijn sollicitatie).
  const hasLetter = draft.value?.letter.paragraphs.some((paragraph) => paragraph.text.trim()) ?? false;
  shareStart.value = { kind: 'application', id: vacancy.value.id, documents: hasLetter ? ['cv', 'letter'] : ['cv'] };
  isSharing.value = true;
}

/** After sharing, a concept may go to Verstuurd: that is still your own choice (iOS markSentQuestion). */
function shared() {
  if (tracking.value?.status === 'concept') asksSent.value?.open();
}

/** "Wat kan ik doen?" and "Oefen het gesprek" go on in a chat with Ayla, about this vacancy. */
function ask(task: 'gaps' | 'interview') {
  if (vacancy.value) void vacancyChat.runTask(task, [vacancy.value as Vacancy]);
}

const documents: { kind: ApplyDocument; title: string }[] = [
  { kind: 'cv', title: APPLY_EDIT_CV },
  { kind: 'letter', title: APPLY_EDIT_LETTER },
];

// The demo invitation comes in a few minutes after "Verstuurd"; it shows without leaving the page.
onMounted(() => {
  timer = setInterval(() => (now.value = new Date()), INVITATION_CHECK_MS);
  void sharing.load();
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
  studio.settle();
});
</script>

<template>
  <div v-if="draft && vacancy && tracking" class="grid items-start gap-5 lg:grid-cols-2">
    <div class="flex min-w-0 flex-col gap-5">
      <section :class="APPLY_CARD" class="flex flex-col gap-3.5 p-4">
        <div class="flex items-center gap-3.5">
          <ApplyCompanyLogo :logo-url="vacancy.logoUrl" :company="vacancy.company" :city="vacancy.city" :size="52" />
          <div class="flex min-w-0 flex-col gap-0.5">
            <h2 class="break-words text-lg font-semibold text-heading">{{ vacancy.title }}</h2>
            <p class="break-words text-sm text-subtle">{{ [vacancy.company, vacancy.city].filter(Boolean).join(' · ') }}</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <ApplyStatusBadge :status="tracking.status" />
          <span
            v-if="distance"
            :class="applyDeadlineIsUrgent(distance) ? 'bg-status-rejected-surface text-status-rejected' : 'bg-chip text-heading'"
            class="inline-flex h-6 items-center rounded-md px-2 text-xs font-medium"
          >
            <span class="sr-only">{{ APPLY_DEADLINE }}:</span>
            {{ applyDeadlineText(distance) }}
          </span>
          <span v-if="liveShare" class="inline-flex h-6 items-center rounded-md bg-tint px-2 text-xs font-medium text-brand">
            {{ applySharedLooks(liveShare.looks.length) }}
          </span>
        </div>
      </section>

      <ApplyInvitationCard v-if="invitation" :invitation="invitation" />

      <section class="flex flex-col gap-2.5" :aria-labelledby="ids.documents">
        <h2 :id="ids.documents" :class="APPLY_SECTION_TITLE">{{ APPLY_YOUR_DOCUMENTS }}</h2>
        <div class="grid grid-cols-2 gap-3.5">
          <button
            v-for="document in documents"
            :key="document.kind"
            type="button"
            :class="APPLY_CARD"
            class="flex flex-col gap-2 p-3 text-center text-sm font-semibold text-brand hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="emit('edit', document.kind)"
          >
            <ApplyPagePreview :draft="draft" :document="document.kind" :photo="account.state.value.avatarUrl" :verified="studio.verified.value" />
            {{ document.title }}
          </button>
        </div>
        <p class="px-1 text-xs text-subtle">{{ applyLastChanged(fromSwiftDate(draft.updatedAt)) }}</p>
      </section>

      <section v-if="canShare" class="flex flex-col gap-2.5" :aria-labelledby="ids.share">
        <h2 :id="ids.share" :class="APPLY_SECTION_TITLE">{{ applyShareTitle(vacancy.company) }}</h2>
        <div :class="APPLY_CARD" class="flex flex-col overflow-hidden">
          <div v-if="shares.length" class="flex flex-col divide-y divide-card-line border-b border-card-line">
            <ShareRow v-for="entry in shares" :key="entry.id" :share="entry" @open="navigateTo({ path: '/profiel', query: { deel: entry.id } })" />
          </div>
          <div class="flex flex-col gap-3 p-4">
            <template v-if="!shares.length">
              <p class="text-sm text-heading">{{ applyShareHint(vacancy.company) }}</p>
              <button type="button" :class="APPLY_PRIMARY_BUTTON" @click="share">{{ APPLY_SHARE_APPLICATION }}</button>
            </template>
            <button v-else type="button" :class="APPLY_SECONDARY_BUTTON" @click="share">{{ APPLY_SHARE_AGAIN }}</button>
          </div>
        </div>
      </section>
    </div>

    <div class="flex min-w-0 flex-col gap-5">
      <ApplyHubStatus />
      <ApplyTimeline v-if="events.length" :events="events" />

      <section v-if="reports.length" class="flex flex-col gap-2.5" :aria-labelledby="ids.practice">
        <h2 :id="ids.practice" :class="APPLY_SECTION_TITLE">{{ APPLY_PRACTICE_REPORTS }}</h2>
        <details v-for="report in reports" :key="report.madeAt" :class="APPLY_CARD" class="group p-4">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-field text-sm font-semibold text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            <span class="flex min-w-0 flex-col gap-0.5">
              {{ APPLY_PRACTICE_REPORT_TITLE }}
              <span class="text-xs font-normal text-subtle">{{ applyPracticeDate(fromSwiftDate(report.madeAt)) }}</span>
            </span>
            <PaveAssetIcon name="IconChevronDown" class="size-3.5 shrink-0 text-brand group-open:rotate-180" />
          </summary>
          <div class="flex flex-col gap-3 pt-3 text-sm text-heading">
            <p>{{ report.verdict }}</p>
            <div v-if="report.strengths?.length">
              <h3 class="font-semibold">{{ APPLY_PRACTICE_STRENGTHS }}</h3>
              <ul class="list-disc pl-5"><li v-for="line in report.strengths" :key="line">{{ line }}</li></ul>
            </div>
            <div v-if="report.improve?.length">
              <h3 class="font-semibold">{{ APPLY_PRACTICE_IMPROVE }}</h3>
              <ul class="list-disc pl-5"><li v-for="line in report.improve" :key="line">{{ line }}</li></ul>
            </div>
            <div v-if="report.examples?.length">
              <h3 class="font-semibold">{{ APPLY_PRACTICE_EXAMPLES }}</h3>
              <dl class="flex flex-col gap-2">
                <div v-for="example in report.examples" :key="example.question">
                  <dt class="text-subtle">{{ example.question }}</dt>
                  <dd>{{ example.answer }}</dd>
                </div>
              </dl>
            </div>
          </div>
        </details>
      </section>

      <section v-if="summary || vacancy.url" class="flex flex-col gap-2.5" :aria-labelledby="ids.vacancy">
        <h2 :id="ids.vacancy" :class="APPLY_SECTION_TITLE">{{ APPLY_THE_VACANCY }}</h2>
        <div :class="APPLY_CARD" class="flex flex-col items-start gap-3 p-4">
          <template v-if="summary">
            <p :class="showsWholeVacancy ? '' : 'line-clamp-4'" class="whitespace-pre-line break-words text-sm text-heading">{{ summary }}</p>
            <button v-if="summary.length > 260" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" :aria-expanded="showsWholeVacancy" @click="showsWholeVacancy = !showsWholeVacancy">
              {{ showsWholeVacancy ? APPLY_SHOW_LESS : APPLY_SHOW_MORE }}
            </button>
          </template>
          <a v-if="vacancy.url" :href="vacancy.url" target="_blank" rel="noopener noreferrer" :class="APPLY_LINK_BUTTON" class="-ml-2 flex items-center gap-2">
            {{ APPLY_OPEN_VACANCY }}
            <PaveAssetIcon name="IconArrowRight" class="size-3.5" />
          </a>
        </div>
      </section>

      <section :class="APPLY_CARD" class="p-4">
        <VacancyEmployerAbout :vacancy="vacancy as Vacancy" />
      </section>

      <section class="flex flex-col gap-2.5" :aria-labelledby="ids.next">
        <h2 :id="ids.next" :class="APPLY_SECTION_TITLE">{{ APPLY_NEXT_STEPS }}</h2>
        <div :class="APPLY_CARD" class="flex flex-col gap-3 p-4">
          <p v-if="!open.length" class="text-sm text-heading">{{ APPLY_ALL_COVERED }}</p>
          <template v-else>
            <div class="flex flex-col gap-1">
              <p class="text-sm font-semibold text-heading">{{ applyStillMissing(open.length) }}</p>
              <p class="text-sm text-subtle">{{ open.slice(0, 4).map((requirement) => requirement.skill).join(', ') }}</p>
            </div>
            <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="ask('gaps')">
              <PaveAssetIcon name="IconPlus" class="size-3.5" />
              {{ APPLY_WHAT_CAN_I_DO }}
            </button>
          </template>
          <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="ask('interview')">
            <PaveAssetIcon name="IconChatBubbleLeftEllipsisSolid" class="size-4" />
            {{ APPLY_PRACTICE }}
          </button>
        </div>
      </section>
    </div>

    <ShareDialog v-model:open="isSharing" :start="shareStart" @shared="shared" />
    <LayoutConfirmSheet
      ref="asksSentRef"
      :title="APPLY_MARK_SENT_QUESTION"
      :message="applyMarkSentHint(vacancy.company)"
      :confirm-label="APPLY_MARK_SENT"
      :cancel-label="APPLY_NOT_NOW"
      is-calm
      @confirm="studio.setStatus('sent')"
    />
  </div>
</template>
