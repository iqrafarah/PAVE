<script setup lang="ts">
import type { ApplyDocument, ApplyStepId, ApplyTemplate } from '~/types/apply';
import type { ShareStart } from '~/types/share';

// The cv maker in the shape of the Ayla chat on web: on the left the steps of the application (iOS: Ontwerp, Inhoud,
// Schrijven) with what was said under them, in the middle the work itself (the vacancy, then the designs, what goes
// in, or the pages), under it Ayla's field with the task and the choices of the step, and on the right the panel to
// change a block, the design or the content. What the steps do is that of iOS ApplicationStudioView.
type Panel = 'design' | 'content' | 'questions';

const emit = defineEmits<{ begin: [withAyla: boolean] }>();
defineProps<{ isBeginning?: boolean }>();

const studio = useApplicationStudio();
const isWide = useWideScreen();
const showsSide = ref(false);
const panel = ref<Panel | null>(null);
const chosen = ref<ApplyTemplate | null>(null);
const print = useTemplateRef<{ print: (document: ApplyDocument) => Promise<void> }>('printRef');
const sharing = useSharing();
const isSharing = ref(false);
const asksSent = useTemplateRef<{ open: () => void }>('asksSentRef');
const shareStart = computed<ShareStart>(() => ({ kind: 'application', id: draft.value?.vacancy.id ?? '', documents: [state.value.document] }));

/** "Delen" in the editor (iOS): shares the application with only the document you are looking at switched on. */
function share() {
  studio.settle();
  if (sharing.state.value.status !== 'ready') void sharing.load();
  isSharing.value = true;
}

function shared() {
  if (studio.tracking.value?.status === 'concept') asksSent.value?.open();
}

const state = computed(() => studio.state.value);
const draft = computed(() => studio.draft.value);
const isCv = computed(() => state.value.document === 'cv');
const step = computed<ApplyStepId>(() => (state.value.isKept ? 'writing' : state.value.stage === 'start' ? 'content' : 'design'));
const isBusy = computed(() => state.value.writing !== null || state.value.isWritingLetter || state.value.writingEntries.length > 0 || state.value.isAsking || state.value.isProposing);
const documents: { id: ApplyDocument; title: string }[] = [
  { id: 'cv', title: APPLY_CV },
  { id: 'letter', title: APPLY_LETTER_SHORT },
];
const panelTitles: Record<Panel, string> = { design: APPLY_DESIGN, content: APPLY_CONTENT, questions: APPLY_QUESTIONS_TITLE };
/** What shows in the panel on the right: the chosen block first, otherwise the panel that was opened. */
const side = computed<'block' | Panel | null>(() => (state.value.selection && step.value === 'writing' ? 'block' : panel.value));

const line = computed(() => {
  if (asksVault.value && !isAllowing.value) return APPLY_VAULT_QUESTION;
  if (state.value.isProposing) return APPLY_PROPOSING;
  if (state.value.isAsking) return APPLY_ASKING;
  if (state.value.writing || state.value.isWritingLetter || state.value.writingEntries.length) return APPLY_AYLA_WRITING;
  return state.value.messages.findLast((message) => !message.fromUser)?.text ?? null;
});
// Ayla may use none of the evidence on the CV: she first asks, as in the chat (Ja, Kies zelf, Nee). Asked once.
const vault = useVault();
const vaultPicker = useTemplateRef<{ open: () => void }>('vaultPickerRef');
const hasAnswered = ref(false);
const isAllowing = ref(false);
const asksVault = computed(() => step.value === 'content' && !hasAnswered.value && studio.itemsForAyla.value.length === 0 && studio.shownSources.value > 0);
/** The evidence on the CV, as the CV shows it. */
const cvItemIds = computed(() => {
  const current = draft.value;
  if (!current) return [];
  return [...new Set(current.cv.sections.filter((section) => section.isVisible).flatMap((section) => section.entries.filter((entry) => entry.isVisible && entry.sourceItemID).map((entry) => entry.sourceItemID!)))];
});

async function answerVault(id: 'yes' | 'choose' | 'no') {
  studio.say(id === 'yes' ? APPLY_VAULT_YES : id === 'choose' ? APPLY_VAULT_CHOOSE : APPLY_VAULT_NO, true);
  if (id === 'choose') {
    vaultPicker.value?.open();
    return;
  }
  if (id === 'no') {
    hasAnswered.value = true;
    studio.say(APPLY_VAULT_DECLINED);
    return;
  }
  await allow(cvItemIds.value);
}

/** Ayla may look at these from now on (ayla_allowed_at), the way the vault sets it. */
async function allow(ids: string[]) {
  isAllowing.value = true;
  try {
    for (const id of ids) {
      const item = vault.state.value.items.find((entry) => entry.id === id);
      if (item && !item.aylaAllowedAt) await vault.setAylaAllowed(id, true);
    }
    await vault.load();
    hasAnswered.value = true;
    studio.say(APPLY_VAULT_ALLOWED(studio.itemsForAyla.value.length));
  } catch {
    studio.say(APPLY_VAULT_FAILED);
  } finally {
    isAllowing.value = false;
  }
}

/** Chosen in the picker: the picker already asked to let Ayla use them; only what is on the CV counts here. */
async function pickForAyla(items: { id: string }[]) {
  if (!items.length) return;
  await allow(items.map((item) => item.id));
}

const choices = computed(() => {
  if (asksVault.value) {
    return [
      { id: 'vault-yes', label: APPLY_VAULT_YES, isMain: true, isDisabled: isAllowing.value },
      { id: 'vault-choose', label: APPLY_VAULT_CHOOSE, isDisabled: isAllowing.value },
      { id: 'vault-no', label: APPLY_VAULT_NO, isDisabled: isAllowing.value },
    ];
  }
  if (step.value === 'design') return [{ id: 'use', label: chosen.value ? applyUseDesign(chosen.value) : APPLY_CHOOSE_DESIGN, isMain: true, isDisabled: !chosen.value }];
  if (step.value === 'content') {
    const isDisabled = state.value.isProposing;
    return [
      { id: 'self', label: APPLY_FILL_YOURSELF, isDisabled },
      { id: 'ayla', label: APPLY_AYLA_FILLS, isMain: true, isDisabled },
    ];
  }
  return [];
});
const suggestions = computed(() => {
  if (step.value !== 'writing') return [];
  const selected = state.value.selection;
  const undo = state.value.before ? [APPLY_UNDO] : [];
  if (selected && studio.textOf(selected)?.trim()) return [...Object.values(APPLY_REWRITE_NAMES), ...undo];
  return [...undo, isCv.value ? APPLY_ASK_PROFILE : APPLY_ASK_LETTER, ...(isCv.value ? [APPLY_ASK_QUESTIONS] : []), ...(isCv.value && state.value.pages > 1 ? [APPLY_MAKE_IT_FIT] : [])];
});
const note = computed(() => (step.value === 'content' && !asksVault.value ? applyAylaUses(studio.itemsForAyla.value.length) : undefined));

function openPanel(next: Panel) {
  studio.select(null);
  panel.value = panel.value === next && isWide.value ? null : next;
  if (next === 'questions' && studio.openQuestions.value === 0 && !state.value.questions.length) void studio.askQuestions();
}

function closeSide() {
  studio.select(null);
  panel.value = null;
}

/** A step in the timeline: back to the designs while nothing is kept yet, later the panel that goes with it. */
function goToStep(id: ApplyStepId) {
  if (!state.value.isKept) {
    if (id === 'design') state.value.stage = 'gallery';
    return;
  }
  if (id === 'writing') closeSide();
  else openPanel(id);
}

async function choose(id: string) {
  if (id.startsWith('vault-')) {
    await answerVault(id === 'vault-yes' ? 'yes' : id === 'vault-choose' ? 'choose' : 'no');
    return;
  }
  if (id === 'use' && chosen.value) {
    studio.say(APPLY_TEMPLATE_NAMES[chosen.value], true);
    await studio.choose(chosen.value);
    studio.say(APPLY_SAID_PROPOSAL);
  } else if (id === 'self' || id === 'ayla') {
    studio.say(id === 'ayla' ? APPLY_AYLA_FILLS : APPLY_FILL_YOURSELF, true);
    emit('begin', id === 'ayla');
  }
}

async function ask(text: string) {
  if ((await studio.ask(text)) === 'questions') openPanel('questions');
}

// What went wrong is said by Ayla, where her latest sentence is, and kept with the rest of the conversation.
watch(() => state.value.problem, (problem) => {
  if (!problem) return;
  studio.say(problem);
  state.value.problem = null;
}, { immediate: true });
// A block that is chosen takes the panel; letting go of it gives the panel back.
watch(() => state.value.selection, (block) => {
  if (block && !isWide.value) panel.value = null;
});
watch(step, () => (panel.value = null));

onBeforeUnmount(() => studio.settle());
</script>

<template>
  <div v-if="draft" class="flex min-h-0 flex-1 bg-surface">
    <ApplySidePanel v-model:open="showsSide" @step="goToStep" />

    <div class="flex min-w-0 flex-1 flex-col bg-canvas">
      <header class="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-2 pt-4 sm:px-6">
        <LayoutMenuLogo />
        <button type="button" :class="APPLY_ROUND_BUTTON" class="md:hidden" :aria-label="APPLY_OPEN_SIDE" :title="APPLY_OPEN_SIDE" aria-haspopup="dialog" @click="showsSide = true">
          <PaveAssetIcon name="IconChatBubbleLeftEllipsisSolid" class="size-4" />
        </button>
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <AylaSlashIcon class="h-6 w-3.5 max-sm:hidden" />
          <!-- On a narrow screen the tools take the row while writing; the card under them says for which vacancy. -->
          <h1 :class="step === 'writing' ? 'max-sm:sr-only' : ''" class="truncate text-xl font-semibold text-brand max-sm:text-base">{{ applyTitle(draft.vacancy) }}</h1>
        </div>
        <template v-if="step === 'writing'">
          <div role="radiogroup" :aria-label="APPLY_YOUR_DOCUMENTS" class="flex rounded-full bg-tile p-1">
            <button
              v-for="document in documents"
              :key="document.id"
              type="button"
              role="radio"
              :aria-checked="state.document === document.id"
              :class="state.document === document.id ? 'bg-white text-heading shadow-sm' : 'text-subtle hover:text-heading'"
              class="min-h-9 min-w-14 rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand"
              @click="studio.showDocument(document.id)"
            >
              {{ document.title }}
            </button>
          </div>
          <button type="button" :class="applyChip(side === 'design')" :aria-pressed="side === 'design'" @click="openPanel('design')">{{ APPLY_DESIGN }}</button>
          <button v-if="isCv" type="button" :class="applyChip(side === 'content')" :aria-pressed="side === 'content'" @click="openPanel('content')">{{ APPLY_CONTENT }}</button>
          <button v-else type="button" :class="applyChip(false)" class="flex items-center gap-1.5" @click="studio.addParagraph()">
            <PaveAssetIcon name="IconPlus" class="size-3" />
            {{ APPLY_PARAGRAPH }}
          </button>
          <button type="button" :class="APPLY_ROUND_BUTTON" :title="`${paveTranslate(isCv ? APPLY_DOWNLOAD_CV : APPLY_DOWNLOAD_LETTER)}. ${paveTranslate(APPLY_DOWNLOAD_HINT)}`" :aria-label="isCv ? APPLY_DOWNLOAD_CV : APPLY_DOWNLOAD_LETTER" @click="print?.print(state.document)">
            <PaveAssetIcon name="IconArrowUpTraySolid" class="size-4" />
          </button>
          <button type="button" :class="applyChip(false)" @click="share">{{ APPLY_SHARE }}</button>
        </template>
      </header>
      <p v-if="step === 'writing'" role="status" class="shrink-0 px-5 text-right text-xs sm:px-7" :class="state.save === 'failed' ? 'font-semibold text-status-rejected' : 'text-subtle'">
        {{ state.save === 'saving' ? APPLY_SAVING : state.save === 'saved' ? APPLY_SAVED : state.save === 'failed' ? APPLY_SAVE_FAILED : ' ' }}
      </p>

      <!-- The work: the vacancy on top, under it the step. -->
      <ApplyCanvas v-if="step === 'writing'">
        <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -->
        <div class="flex w-full max-w-200 flex-col gap-2" @click.stop>
          <ApplyVacancyCard :vacancy="draft.vacancy" />
          <button
            v-if="isCv"
            type="button"
            :class="APPLY_CARD"
            class="flex items-center justify-between gap-3 px-4 py-2 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="openPanel('content')"
          >
            <span class="flex items-center gap-2 text-sm font-semibold text-heading">
              <PaveAssetIcon name="IconDatabase" class="size-4 text-brand" />
              {{ APPLY_AYLA_MAY_USE }}
            </span>
            <span class="text-xs text-subtle">{{ applyAylaMayUseCount(studio.shownForAyla.value, studio.shownSources.value) }}</span>
          </button>
        </div>
      </ApplyCanvas>
      <div v-else class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4 pt-2 sm:px-6">
        <ApplyVacancyCard :vacancy="draft.vacancy" />
        <ApplyContentStep v-if="step === 'content'" />
        <ApplyGallery v-else v-model:chosen="chosen" @choose="chosen = $event; choose('use')" />
      </div>

      <!-- On a narrow screen editing a block comes up from below, so the page stays in view above it. -->
      <section v-if="!isWide && side === 'block' && state.selection" class="flex max-h-[55%] shrink-0 flex-col border-t border-card-line bg-white shadow-modal" :aria-label="APPLY_CONTENT">
        <div class="flex shrink-0 justify-end px-4 pt-2">
          <button type="button" :class="APPLY_LINK_BUTTON" @click="closeSide">{{ APPLY_DONE }}</button>
        </div>
        <div class="min-h-0 overflow-y-auto px-5 pb-5">
          <ApplyBlockEditor :key="applyBlockKey(state.selection)" :block="state.selection" />
        </div>
      </section>
      <ApplyAskTray
        v-else
        :task="isCv ? APPLY_TASK_CV : APPLY_TASK_LETTER"
        :line="line"
        :is-busy="isBusy || isBeginning"
        :choices="choices"
        :suggestions="suggestions"
        :note="note"
        @choose="choose"
        @ask="ask"
      />
    </div>

    <!-- The panel beside the work on a wide screen. -->
    <aside v-if="isWide && side" class="flex w-90 shrink-0 flex-col border-l border-rail-line bg-sidebar" :aria-label="side === 'block' ? APPLY_CONTENT : panelTitles[side]">
      <div class="flex shrink-0 items-center justify-between gap-3 px-5 pt-4.75">
        <h2 class="font-heading text-lg font-semibold text-heading">{{ side === 'block' ? APPLY_CONTENT : panelTitles[side] }}</h2>
        <button type="button" class="flex size-9 items-center justify-center rounded-field hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand" :aria-label="APPLY_PANEL_CLOSE" :title="APPLY_PANEL_CLOSE" @click="closeSide">
          <PaveAssetIcon name="IconXMark" class="size-3.5 text-brand" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto p-5">
        <ApplyBlockEditor v-if="side === 'block' && state.selection" :key="applyBlockKey(state.selection)" :block="state.selection" />
        <ApplyDesignPanel v-else-if="side === 'design'" />
        <ApplyContentPanel v-else-if="side === 'content'" @questions="openPanel('questions')" />
        <ApplyQuestionsPanel v-else-if="side === 'questions'" />
      </div>
    </aside>

    <!-- The same panels as a window on a narrow screen. -->
    <template v-if="!isWide">
      <VaultSheet :open="panel === 'design'" :title="APPLY_DESIGN" width="narrow" @update:open="panel = null">
        <ApplyDesignPanel />
      </VaultSheet>
      <VaultSheet :open="panel === 'content'" :title="APPLY_CONTENT" @update:open="panel = null">
        <ApplyContentPanel @questions="openPanel('questions')" />
      </VaultSheet>
      <VaultSheet :open="panel === 'questions'" :title="APPLY_QUESTIONS_TITLE" @update:open="panel = null">
        <ApplyQuestionsPanel />
      </VaultSheet>
    </template>

    <ApplyMeasurer />
    <ApplyPrint ref="printRef" />
    <AylaVaultPicker ref="vaultPickerRef" @pick="pickForAyla" />
    <ShareDialog v-if="draft && state.isKept" v-model:open="isSharing" :start="shareStart" @shared="shared" />
    <LayoutConfirmSheet
      v-if="draft"
      ref="asksSentRef"
      :title="APPLY_MARK_SENT_QUESTION"
      :message="applyMarkSentHint(draft.vacancy.company)"
      :confirm-label="APPLY_MARK_SENT"
      :cancel-label="APPLY_NOT_NOW"
      is-calm
      @confirm="studio.setStatus('sent')"
    />
  </div>
</template>
