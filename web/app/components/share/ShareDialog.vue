<script setup lang="ts">
import type { ApplyDocument, ApplyDraft } from '~/types/apply';
import type { ProfileShare, ShareDays, ShareDocumentKind, ShareDraft, ShareSelection, ShareStart } from '~/types/share';

// Delen, the one screen for every share (iOS QuickShareSheet, with the check of ShareComposer): your profile (Snel
// delen), a selection you kept, what a kind of recipient usually needs, or an application with its CV and letter as pdfs. Choose what, with whom and how long; then
// read back what will happen and confirm it. Only then the share exists, with its QR code and link. While it is open
// you see the moment someone looks, and you can stop it right away.
const props = defineProps<{ start: ShareStart }>();

const isOpen = defineModel<boolean>('open', { required: true });

const emit = defineEmits<{
  // Closed after sharing: the page opens the share.
  shared: [shareId: string];
}>();

type Step = 'choose' | 'preview' | 'check' | 'shown' | 'stopped';

const POLL_MS = 4000;
const WHOLE = '';
const APPLICATION_DAYS: ShareDays = 14;
const SHOWN_APPLICATIONS = 3;

const sharing = useSharing();
const vault = useVault();
const account = useAccount();
const applications = useApplications();
const pdfMaker = useTemplateRef<{ make: (draft: ApplyDraft, document: ApplyDocument) => Promise<Blob> }>('pdfMakerRef');

const step = ref<Step>('choose');
const choice = ref(WHOLE);
const recipient = ref('');
const days = ref<ShareDays>(1);
const includesEmail = ref(false);
const includesPhoto = ref(true);
// What you changed by hand under "Pas aan"; null follows the choice above.
const custom = ref<{ items: string[]; files: string[]; hidden: string[] } | null>(null);
const adjusts = ref(false);
const showsMore = ref(false);
const organisation = ref('');
const title = ref('');
const purpose = ref('');
const allowsDownload = ref(false);
const created = ref<ProfileShare | null>(null);
const includesCv = ref(true);
const includesLetter = ref(true);
const showsAllApplications = ref(false);
// The order of the applications, fixed when the screen opens: the one it started on first, then the newest.
const applicationOrder = ref<string[]>([]);
const isMakingDocuments = ref(false);
const isStopping = ref(false);
const ids = { who: useId(), organisation: useId(), title: useId(), purpose: useId(), what: useId(), more: useId(), adjust: useId() };
let poll: ReturnType<typeof setInterval> | undefined;

const items = computed(() => vault.state.value.items);
const shareable = computed(() => shareableItems(items.value));
const selections = computed(() => sharing.state.value.selections ?? []);
const startTemplate = computed(() => (props.start.kind === 'template' ? props.start.template : null));
const name = computed(() => account.state.value.fullName ?? account.state.value.preferredName ?? '');
const hasPhoto = computed(() => Boolean(account.state.value.avatarPath));
const application = computed(() => (choice.value.startsWith('app:') ? applications.find(choice.value.slice(4)) : null));
const orderedApplications = computed(() => {
  const drafts = applications.state.value.drafts;
  const first = applicationOrder.value.map((id) => drafts.find((draft) => draft.vacancy.id === id)).filter((draft) => draft !== undefined);
  const rest = drafts.filter((draft) => !applicationOrder.value.includes(draft.vacancy.id)).sort((a, b) => b.updatedAt - a.updatedAt);
  return [...first, ...rest];
});
const shownApplications = computed(() => (showsAllApplications.value ? orderedApplications.value : orderedApplications.value.slice(0, SHOWN_APPLICATIONS)));

/** A kept selection, or for a kind of recipient the one PAVE would start with. */
const chosenSelection = computed<ShareSelection | null>(() => {
  if (choice.value.startsWith('sel:')) return selections.value.find((selection) => `sel:${selection.id}` === choice.value) ?? null;
  if (choice.value.startsWith('kind:') && startTemplate.value) {
    return starterSelection(startTemplate.value, items.value, SHARE_TEMPLATE_TITLES[startTemplate.value]);
  }
  return null;
});

const template = computed(() => (application.value ? 'employer' : (chosenSelection.value?.template ?? 'employer')));

/** The evidence an application's CV is built from, so a tick on the CV can be opened. */
function behindCv(draft: ApplyDraft) {
  const ids = new Set(
    draft.cv.sections.filter((section) => section.isVisible).flatMap((section) => section.entries).filter((entry) => entry.isVisible).map((entry) => entry.sourceItemID),
  );
  return shareable.value.map((item) => item.id).filter((id) => ids.has(id));
}

const draft = computed<ShareDraft>(() => {
  const selection = chosenSelection.value;
  const applied = application.value;
  const wanted = custom.value?.items ?? (applied ? behindCv(applied) : null) ?? selection?.itemIds ?? shareable.value.map((item) => item.id);
  const itemIds = items.value.map((item) => item.id).filter((id) => wanted.includes(id));
  // Your whole profile goes briefly; a selection says which pieces do; an application shows them in full.
  const brief = applied ? [] : selection ? selection.briefIds.filter((id) => itemIds.includes(id)) : itemIds;
  const fileIds = custom.value?.files ?? (selection ? selectionFileIds(selection, items.value) : defaultShareFileIds(items.value));
  const files = items.value
    .filter((item) => itemIds.includes(item.id) && fileIds.includes(item.id) && hasShareDocument(item))
    .map((item) => item.id);
  const hidden = meaningfulHiddenFiles(custom.value?.hidden ?? selection?.hiddenFileIds ?? [], items.value, files);
  const diploma = newestDiploma(items.value);
  const who = recipient.value.trim();
  const company = applied?.vacancy.company ?? '';
  return {
    title: title.value.trim() || (applied ? SHARE_APPLICATION_TITLE(applied.vacancy.title, company) : SHARE_QUICK_TITLE(selection?.name ?? SHARE_WHOLE)),
    recipientName: who || company || SHARE_QUICK_RECIPIENT,
    recipientOrganisation: organisation.value.trim() || company,
    purpose: purpose.value,
    template: template.value,
    itemIds,
    content: {
      profile: {
        name: name.value,
        headline: applied?.cv.headline.trim() || selection?.headline.trim() || (diploma ? SHARE_STUDENT(diploma.title) : undefined),
        email: includesEmail.value ? (account.state.value.email ?? undefined) : undefined,
        summary: applied?.cv.profile.trim() || selection?.summary.trim() || undefined,
        showsPhoto: includesPhoto.value && hasPhoto.value ? true : undefined,
      },
      cv: applied && includesCv.value ? applied.cv : undefined,
      letter: applied && includesLetter.value ? applied.letter : undefined,
      vacancyID: applied?.vacancy.id,
      brief: brief.length ? brief : undefined,
      files: files.length ? files : undefined,
      hiddenFiles: hidden.length ? hidden : undefined,
    },
    allowsDownload: allowsDownload.value,
    days: days.value,
  };
});

const problem = computed(() => shareDraftProblem(draft.value));
/** What keeps the button grey, so it is never a puzzle. */
const whyNot = computed(() => {
  if (!problem.value) return null;
  if (application.value) return SHARE_CHOOSE_SOMETHING_OR_DOCUMENT;
  return shareable.value.length ? SHARE_CHOOSE_SOMETHING : SHARE_EMPTY;
});
const until = computed(() => shareEnd(draft.value.days));
const fileNames = computed(() => {
  // The pdfs of an application go along as files too.
  const applied = application.value;
  const pdfs = applied ? (['cv', 'letter'] as const).filter((kind) => draft.value.content[kind]).map((kind) => `${applyPdfName(kind, applied.cv.name, applied.vacancy.company)}.pdf`) : [];
  return [
    ...pdfs,
    ...items.value
      .filter((item) => draft.value.content.files?.includes(item.id))
      .flatMap((item) => shareDocuments(item, draft.value.content.hiddenFiles ?? []))
      .map((file) => file.name),
  ];
});
/** The share as it is now, with its looks, while the window polls. */
const live = computed(() => (created.value ? (sharing.find(created.value.id) ?? created.value) : null));
const latestLook = computed(() => live.value?.looks[0] ?? null);
const sheetTitle = computed(() => {
  if (step.value === 'check') return SHARE_CHECK;
  if (step.value === 'preview') return SHARE_PREVIEW;
  if (step.value === 'shown') return SHARE_SHARED;
  if (step.value === 'stopped') return SHARE_STOPPED_TITLE;
  return props.start.kind === 'profile' ? SHARE_QUICK : SHARE_SCREEN_TITLE;
});
const checkRows = computed(() =>
  [
    { title: SHARE_CHECK_WHAT, value: SHARE_CHECK_WHAT_VALUE(draft.value.itemIds.length, draft.value.content) },
    { title: SHARE_CHECK_ABOUT, value: shareCheckAbout(draft.value) },
    { title: SHARE_CHECK_WHO, value: shareCheckWho(draft.value) },
    { title: SHARE_CHECK_PURPOSE, value: draft.value.purpose.trim() },
    { title: SHARE_CHECK_UNTIL, value: SHARE_CHECK_UNTIL_VALUE(until.value) },
    { title: SHARE_CHECK_RIGHTS, value: SHARE_CHECK_RIGHTS_VALUE(draft.value.allowsDownload) },
    { title: SHARE_CHECK_FILES, value: fileNames.value.length ? SHARE_FILES_GOING(fileNames.value) : SHARE_FILES_NONE },
  ].filter((row) => row.value),
);

function begin() {
  step.value = 'choose';
  created.value = null;
  custom.value = null;
  adjusts.value = false;
  showsMore.value = false;
  recipient.value = '';
  organisation.value = '';
  title.value = '';
  purpose.value = '';
  allowsDownload.value = false;
  includesEmail.value = false;
  includesPhoto.value = true;
  includesCv.value = true;
  includesLetter.value = true;
  showsAllApplications.value = false;
  applicationOrder.value = [];
  days.value = 1;
  sharing.state.value.problem = null;
  if (applications.state.value.status !== 'ready') void applications.load();
  const { start } = props;
  if (start.kind === 'selection') {
    choice.value = `sel:${start.id}`;
    const kept = selections.value.find((selection) => selection.id === start.id);
    // A selection without its own duration keeps what fits its recipient (share_profiles.duration_days is null then).
    if (kept) days.value = kept.days ?? shareTemplateDays(kept.template);
  } else if (start.kind === 'application') {
    choice.value = `app:${start.id}`;
    applicationOrder.value = [start.id];
    recipient.value = applications.find(start.id)?.vacancy.company ?? '';
    days.value = APPLICATION_DAYS;
    if (start.documents) {
      includesCv.value = start.documents.includes('cv');
      includesLetter.value = start.documents.includes('letter');
    }
  } else if (start.kind === 'template') {
    choice.value = `kind:${start.template}`;
    days.value = start.days ?? shareTemplateDays(start.template);
    recipient.value = start.recipient ?? '';
  } else {
    choice.value = WHOLE;
  }
}

function choose(id: string) {
  choice.value = id;
  custom.value = null;
}

function toggleAdjust() {
  if (!adjusts.value && !custom.value) {
    custom.value = {
      items: [...draft.value.itemIds],
      files: [...(draft.value.content.files ?? [])],
      hidden: [...(draft.value.content.hiddenFiles ?? [])],
    };
  }
  adjusts.value = !adjusts.value;
}

async function confirm() {
  const shared = draft.value;
  const applied = application.value;
  const share = await sharing.create(shared);
  if (!share) return;
  // The link exists from here on: a pdf that does not make it never hides it (iOS SharingModel.create).
  if (applied && (shared.content.cv || shared.content.letter)) {
    isMakingDocuments.value = true;
    try {
      const files: Partial<Record<ShareDocumentKind, Blob>> = {};
      if (shared.content.cv) files.cv = await pdfMaker.value!.make(applied, 'cv');
      if (shared.content.letter) files.letter = await pdfMaker.value!.make(applied, 'letter');
      if (!(await sharing.attachDocuments(share, files))) sharing.state.value.problem = SHARE_DOCUMENTS_FAILED;
    } catch {
      sharing.state.value.problem = SHARE_DOCUMENTS_FAILED;
    }
    isMakingDocuments.value = false;
  }
  created.value = share;
  step.value = 'shown';
}

async function stop() {
  if (!live.value) return;
  isStopping.value = true;
  const isStopped = await sharing.revoke(live.value);
  isStopping.value = false;
  if (isStopped) step.value = 'stopped';
}

function close() {
  isOpen.value = false;
}

watch(isOpen, (open) => {
  if (open) {
    begin();
    return;
  }
  const shared = step.value === 'shown' ? created.value : null;
  if (shared) emit('shared', shared.id);
});

// While the code is on screen, a look shows up within seconds.
watch(
  () => isOpen.value && step.value === 'shown',
  (isShown) => {
    clearInterval(poll);
    if (isShown) poll = setInterval(() => sharing.loadShares(), POLL_MS);
  },
);
onBeforeUnmount(() => clearInterval(poll));

const field =
  'h-11 w-full rounded-field border border-field-line bg-white px-3 text-sm font-medium text-heading outline-none placeholder:font-normal placeholder:text-subtle focus:border-brand';
const label = 'text-sm font-semibold text-heading';
const primaryButton =
  'min-h-10 rounded-field bg-brand px-5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50';
const secondaryButton =
  'min-h-10 rounded-field bg-field-line px-4 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const linkButton =
  'min-h-10 rounded-md px-1 text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50';
const option =
  'flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand';
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="sheetTitle">
    <div v-if="step === 'choose'" class="flex flex-col gap-5 pb-2">
      <p class="text-sm font-medium text-subtle">{{ SHARE_QUICK_INTRO }}</p>

      <fieldset class="flex flex-col gap-2">
        <legend :id="ids.what" class="mb-2 px-1 text-sm font-semibold text-subtle">{{ SHARE_WHAT }}</legend>
        <div class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
          <label :class="option">
            <input type="radio" name="share-what" class="sr-only" :checked="choice === WHOLE" @change="choose(WHOLE)" />
            <ShareTileIcon name="IconUserSolid" :is-muted="choice !== WHOLE" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm font-semibold text-heading">{{ SHARE_WHOLE }}</span>
              <span class="text-xs text-subtle">{{ SHARE_WHOLE_DETAIL(shareable.length) }}</span>
            </span>
            <ShareCheckMark :is-on="choice === WHOLE" round />
          </label>
          <label v-for="kept in selections" :key="kept.id" :class="option">
            <input type="radio" name="share-what" class="sr-only" :checked="choice === `sel:${kept.id}`" @change="choose(`sel:${kept.id}`)" />
            <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[kept.template]" :is-muted="choice !== `sel:${kept.id}`" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm font-semibold text-heading">{{ kept.name }}</span>
              <span class="text-xs text-subtle">{{ shareSelectionSummary(kept) }}</span>
            </span>
            <ShareCheckMark :is-on="choice === `sel:${kept.id}`" round />
          </label>
          <label v-if="startTemplate" :class="option">
            <input
              type="radio"
              name="share-what"
              class="sr-only"
              :checked="choice === `kind:${startTemplate}`"
              @change="choose(`kind:${startTemplate}`)"
            />
            <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[startTemplate]" :is-muted="choice !== `kind:${startTemplate}`" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm font-semibold text-heading">{{ SHARE_TEMPLATE_TITLES[startTemplate] }}</span>
              <span class="text-xs text-subtle">{{ SHARE_TEMPLATE_HINTS[startTemplate] }}</span>
            </span>
            <ShareCheckMark :is-on="choice === `kind:${startTemplate}`" round />
          </label>
        </div>
      </fieldset>

      <fieldset v-if="orderedApplications.length" class="flex flex-col gap-2">
        <legend class="mb-2 px-1 text-sm font-semibold text-subtle">{{ SHARE_OR_APPLICATION }}</legend>
        <div class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
          <label v-for="kept in shownApplications" :key="kept.vacancy.id" :class="option">
            <input
              type="radio"
              name="share-what"
              class="sr-only"
              :checked="choice === `app:${kept.vacancy.id}`"
              @change="choose(`app:${kept.vacancy.id}`)"
            />
            <ShareTileIcon name="IconBriefcaseSolid" :is-muted="choice !== `app:${kept.vacancy.id}`" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm font-semibold text-heading">{{ applyTitle(kept.vacancy) }}</span>
              <span class="text-xs text-subtle">{{ SHARE_APPLICATION_OPTION(kept.vacancy.title) }}</span>
            </span>
            <ShareCheckMark :is-on="choice === `app:${kept.vacancy.id}`" round />
          </label>
          <button
            v-if="orderedApplications.length > shownApplications.length"
            type="button"
            class="min-h-11 text-sm font-semibold text-brand hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
            @click="showsAllApplications = true"
          >
            {{ SHARE_SHOW_ALL_APPLICATIONS(orderedApplications.length) }}
          </button>
        </div>
      </fieldset>

      <div class="flex flex-col gap-2">
        <p class="flex flex-wrap items-center gap-x-2 px-1 text-xs text-subtle">
          {{ SHARE_GOES(draft.itemIds.length, draft.content.files?.length ?? 0) }}
          <button
            type="button"
            :aria-expanded="adjusts"
            :aria-controls="ids.adjust"
            class="min-h-8 rounded-md font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="toggleAdjust"
          >
            {{ SHARE_ADJUST }}
          </button>
        </p>
        <div v-if="adjusts && custom" :id="ids.adjust" class="flex flex-col gap-3 rounded-xl bg-surface p-3">
          <p class="text-xs text-subtle">{{ SHARE_ADJUST_HINT }}</p>
          <ShareItemsPicker
            v-model:chosen="custom.items"
            v-model:files="custom.files"
            v-model:hidden="custom.hidden"
            :items="items"
            :template="template"
          />
        </div>
      </div>

      <section v-if="application" class="flex flex-col gap-2">
        <h3 class="px-1 text-sm font-semibold text-subtle">{{ SHARE_APPLICATION }}</h3>
        <div class="flex flex-col divide-y divide-card-line rounded-xl border border-card-line bg-white">
          <SettingsSwitch v-model="includesCv" :title="APPLY_CV" class="px-3 py-1" />
          <SettingsSwitch v-model="includesLetter" :title="APPLY_LETTER" class="px-3 py-1" />
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <label :for="ids.who" class="px-1 text-sm font-semibold text-subtle">{{ SHARE_WHO }}</label>
        <div class="flex flex-col divide-y divide-card-line rounded-xl border border-card-line bg-white">
          <div class="p-3">
            <input :id="ids.who" v-model="recipient" type="text" maxlength="120" autocomplete="off" :placeholder="SHARE_WHO_PROMPT" :class="field" />
          </div>
          <SettingsSwitch v-model="includesEmail" :title="SHARE_EMAIL" class="px-3 py-1" />
          <SettingsSwitch v-if="hasPhoto" v-model="includesPhoto" :title="SHARE_PHOTO" class="px-3 py-1" />
        </div>
      </section>

      <ShareDaysChips v-model="days" :label="SHARE_HOW_LONG" />

      <div class="flex flex-wrap gap-x-5">
        <button type="button" :class="linkButton" :disabled="Boolean(problem)" @click="step = 'preview'">{{ SHARE_SEES }}</button>
        <button type="button" :class="linkButton" :aria-expanded="showsMore" :aria-controls="ids.more" @click="showsMore = !showsMore">
          {{ SHARE_MORE_OPTIONS }}
        </button>
      </div>

      <div v-if="showsMore" :id="ids.more" class="flex flex-col gap-4">
        <div class="flex flex-col gap-1.5">
          <label :for="ids.organisation" :class="label">{{ SHARE_ORGANISATION }}</label>
          <input :id="ids.organisation" v-model="organisation" type="text" maxlength="120" :placeholder="SHARE_ORGANISATION_PROMPT" :class="field" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label :for="ids.title" :class="label">{{ SHARE_TITLE }}</label>
          <input :id="ids.title" v-model="title" type="text" maxlength="120" :placeholder="draft.title || SHARE_TITLE_PROMPT" :class="field" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label :for="ids.purpose" :class="label">{{ SHARE_PURPOSE }}</label>
          <input :id="ids.purpose" v-model="purpose" type="text" maxlength="200" :placeholder="SHARE_PURPOSE_PROMPT" :class="field" />
        </div>
        <div class="flex flex-col gap-2">
          <div class="rounded-xl border border-card-line bg-white px-3 py-1">
            <SettingsSwitch v-model="allowsDownload" :title="SHARE_ALLOWS_DOWNLOAD" />
          </div>
          <p class="px-1 text-xs text-subtle">{{ SHARE_DOWNLOAD_HINT }}</p>
        </div>
      </div>
    </div>

    <ShareRecipientPreview
      v-else-if="step === 'preview'"
      :content="draft.content"
      :item-ids="draft.itemIds"
      :note="SHARE_RECIPIENT_FOR(draft, SHARE_DAYS_TITLE(draft.days))"
      class="pb-2"
    />

    <div v-else-if="step === 'check'" class="flex flex-col gap-4 pb-2">
      <dl class="flex flex-col divide-y divide-card-line rounded-xl border border-card-line bg-white">
        <div v-for="row in checkRows" :key="row.title" class="flex gap-3 px-3 py-3 max-sm:flex-col max-sm:gap-0.5">
          <dt class="w-28 shrink-0 text-sm text-subtle">{{ row.title }}</dt>
          <dd class="min-w-0 flex-1 break-words text-sm font-medium text-heading">{{ row.value }}</dd>
        </div>
      </dl>
      <p class="text-xs text-subtle">{{ SHARE_CHECK_FOOTER }}</p>
      <p class="text-xs text-subtle">{{ SHARE_CHECK_AYLA }}</p>
    </div>

    <div v-else-if="step === 'shown' && live" class="mx-auto flex w-full max-w-100 flex-col items-center gap-4 pb-2">
      <p class="text-center text-sm font-medium text-subtle">{{ SHARE_SHARED_HINT(live.recipientName) }}</p>
      <ShareCodeCard :share="live" :is-dimmed="isStopping" class="w-full" />
      <p role="status" class="flex items-center gap-2.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-heading">
        <span
          :class="latestLook ? 'bg-brand' : 'animate-pulse bg-subtle motion-reduce:animate-none'"
          class="size-2 shrink-0 rounded-full"
          aria-hidden="true"
        />
        {{ latestLook ? SHARE_LOOKED(latestLook.date, latestLook.viewerName) : SHARE_WAITING }}
      </p>
      <p class="text-center text-xs text-subtle">{{ SHARE_ENDS(live.expiresAt) }}</p>
      <button
        type="button"
        :disabled="isStopping"
        class="min-h-10 rounded-md px-2 text-sm font-semibold text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
        @click="stop"
      >
        {{ SHARE_STOP }}
      </button>
    </div>

    <div v-else-if="step === 'stopped'" class="mx-auto flex max-w-90 flex-col items-center gap-3 py-6 text-center">
      <span class="flex size-18 items-center justify-center rounded-empty-icon bg-tint text-brand" aria-hidden="true">
        <PaveAssetIcon name="IconCheckBadgeSolid" class="size-7.5" />
      </span>
      <p class="text-sm font-medium text-subtle">{{ SHARE_STOPPED }}</p>
    </div>

    <template #footer>
      <p
        v-if="sharing.state.value.problem || (step === 'choose' && whyNot)"
        :role="sharing.state.value.problem ? 'alert' : undefined"
        :class="sharing.state.value.problem ? 'text-danger' : 'text-subtle'"
        class="w-full text-right text-xs"
      >
        {{ sharing.state.value.problem ?? whyNot }}
      </p>
      <template v-if="step === 'choose'">
        <button type="button" :class="secondaryButton" @click="close">{{ SHARE_CANCEL }}</button>
        <button type="button" :class="primaryButton" :disabled="Boolean(problem)" @click="step = 'check'">{{ SHARE_MAKE }}</button>
      </template>
      <button v-else-if="step === 'preview'" type="button" :class="secondaryButton" @click="step = 'choose'">{{ SHARE_BACK }}</button>
      <template v-else-if="step === 'check'">
        <button type="button" :class="secondaryButton" :disabled="sharing.state.value.isCreating || isMakingDocuments" @click="step = 'choose'">{{ SHARE_BACK }}</button>
        <button type="button" :class="primaryButton" :disabled="Boolean(problem) || sharing.state.value.isCreating || isMakingDocuments" @click="confirm">
          {{ isMakingDocuments ? SHARE_MAKING_DOCUMENTS : sharing.state.value.isCreating ? SHARE_SHARING : SHARE_CONFIRM }}
        </button>
      </template>
      <button v-else-if="step === 'shown'" type="button" :class="primaryButton" @click="close">{{ SHARE_DONE }}</button>
      <template v-else>
        <button type="button" :class="secondaryButton" @click="begin">{{ SHARE_AGAIN }}</button>
        <button type="button" :class="primaryButton" @click="close">{{ SHARE_DONE }}</button>
      </template>
    </template>
  </VaultSheet>
  <ApplyPdfMaker ref="pdfMakerRef" />
</template>
