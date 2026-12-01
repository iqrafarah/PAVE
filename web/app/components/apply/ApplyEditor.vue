<script setup lang="ts">
import type { ApplyDocument } from '~/types/apply';

// Writing the CV and the letter (iOS ApplicationStudioView, the editor): the pages on a canvas with every block to
// click and change. On a wide screen the panel sits next to the pages; on a narrow one the pages fill the screen and
// editing comes up from below, so the page stays in view above it.
const emit = defineEmits<{ back: [] }>();

type Panel = 'content' | 'design';

const studio = useApplicationStudio();
const isWide = useWideScreen();
const panel = ref<Panel>('content');
const showsDesign = ref(false);
const showsContent = ref(false);
const showsQuestions = ref(false);
const print = useTemplateRef<{ print: (document: ApplyDocument) => Promise<void> }>('print');
const ids = { documents: useId(), panel: useId() };

const state = computed(() => studio.state.value);
const isCv = computed(() => state.value.document === 'cv');
const isAylaWriting = computed(() => (isCv.value ? state.value.writing?.kind === 'profile' : state.value.isWritingLetter));
const documents: { id: ApplyDocument; title: string }[] = [
  { id: 'cv', title: APPLY_CV },
  { id: 'letter', title: APPLY_LETTER_SHORT },
];
const panels: { id: Panel; title: string }[] = [
  { id: 'content', title: APPLY_CONTENT },
  { id: 'design', title: APPLY_DESIGN },
];
const questionsTitle = computed(() => (studio.openQuestions.value > 0 ? applyAylaAsks(studio.openQuestions.value) : APPLY_ASK_ON));

// A block that is chosen shows in the content panel.
watch(() => state.value.selection, (block) => {
  if (block) panel.value = 'content';
});

function write() {
  if (isCv.value) void studio.writeProfile();
  else void studio.writeLetter();
}

function openQuestions() {
  showsContent.value = false;
  showsQuestions.value = true;
  if (studio.openQuestions.value === 0) void studio.askQuestions();
}

onBeforeUnmount(() => studio.settle());
</script>

<template>
  <div v-if="studio.draft.value" class="flex min-h-0 flex-1 flex-col bg-surface">
    <div class="flex shrink-0 items-center gap-2.5 px-4 py-2.5">
      <button type="button" :class="APPLY_ROUND_BUTTON" :aria-label="APPLY_BACK_TO_APPLICATION" :title="APPLY_BACK_TO_APPLICATION" @click="emit('back')">
        <LayoutPaveIcon name="arrowLeft" class="size-4" />
      </button>
      <div class="flex min-w-0 flex-1 justify-center">
        <div role="radiogroup" :aria-label="applyTitle(studio.draft.value.vacancy)" class="flex rounded-full bg-tile p-1">
          <button
            v-for="document in documents"
            :key="document.id"
            type="button"
            role="radio"
            :aria-checked="state.document === document.id"
            :class="state.document === document.id ? 'bg-white text-heading shadow-sm' : 'text-subtle hover:text-heading'"
            class="min-h-9 min-w-20 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand"
            @click="studio.showDocument(document.id)"
          >
            {{ document.title }}
          </button>
        </div>
      </div>
      <button type="button" :class="APPLY_SECONDARY_BUTTON" class="max-sm:size-11 max-sm:px-0" :title="APPLY_DOWNLOAD_HINT" :aria-label="isCv ? APPLY_DOWNLOAD_CV : APPLY_DOWNLOAD_LETTER" @click="print?.print(state.document)">
        <LayoutPaveIcon name="download" class="size-4" />
        <span class="max-sm:hidden">{{ isCv ? APPLY_DOWNLOAD_CV : APPLY_DOWNLOAD_LETTER }}</span>
      </button>
    </div>
    <div class="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 text-xs text-subtle">
      <p class="truncate">{{ applyWritingStep(studio.draft.value.vacancy) }}</p>
      <p role="status" class="shrink-0" :class="state.save === 'failed' ? 'font-semibold text-status-rejected' : ''">
        {{ state.save === 'saving' ? APPLY_SAVING : state.save === 'saved' ? APPLY_SAVED : '' }}
      </p>
    </div>
    <p v-if="state.save === 'failed'" role="alert" class="mx-4 mb-2 rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ APPLY_SAVE_FAILED }}</p>
    <ApplyProblem class="mx-4 mb-2" />

    <div class="flex min-h-0 flex-1">
      <aside v-if="isWide" class="flex w-90 shrink-0 flex-col gap-5 overflow-y-auto border-r border-card-line p-5" :aria-label="APPLY_CONTENT">
        <div role="tablist" :aria-label="APPLY_DESIGN" class="flex rounded-full bg-tile p-1">
          <button
            v-for="option in panels"
            :id="`${ids.panel}-${option.id}`"
            :key="option.id"
            type="button"
            role="tab"
            :aria-selected="panel === option.id"
            :aria-controls="`${ids.panel}-body`"
            :class="panel === option.id ? 'bg-white text-heading shadow-sm' : 'text-subtle hover:text-heading'"
            class="min-h-9 flex-1 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand"
            @click="panel = option.id"
          >
            {{ option.title }}
          </button>
        </div>
        <div :id="`${ids.panel}-body`" role="tabpanel" :aria-labelledby="`${ids.panel}-${panel}`" class="flex flex-col gap-5">
          <ApplyDesignPanel v-if="panel === 'design'" />
          <template v-else-if="state.selection">
            <ApplyBlockEditor :key="applyBlockKey(state.selection)" :block="state.selection" />
            <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="studio.select(null)">{{ APPLY_DONE }}</button>
          </template>
          <template v-else>
            <ApplyAylaCard />
            <button v-if="!isCv" type="button" :class="APPLY_SECONDARY_BUTTON" @click="studio.addParagraph()">
              <LayoutPaveIcon name="plus" class="size-3.5" />
              {{ APPLY_ADD_PARAGRAPH }}
            </button>
            <template v-else>
              <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="showsContent = true">{{ APPLY_WHAT_GOES_IN }}</button>
              <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="openQuestions">
                <LayoutAylaGlyph class="h-3.5 w-3" />
                {{ questionsTitle }}
              </button>
            </template>
            <p class="text-xs text-subtle">{{ APPLY_CLICK_TO_EDIT }}</p>
          </template>
        </div>
      </aside>

      <div class="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <ApplyCanvas />

        <template v-if="!isWide">
          <!-- Editing comes up from below, so the page stays in view above it. -->
          <section v-if="state.selection" class="flex max-h-[55%] shrink-0 flex-col border-t border-card-line bg-white shadow-modal" :aria-label="APPLY_CONTENT">
            <div class="flex shrink-0 justify-end px-4 pt-2">
              <button type="button" :class="APPLY_LINK_BUTTON" @click="studio.select(null)">{{ APPLY_DONE }}</button>
            </div>
            <div class="min-h-0 overflow-y-auto px-5 pb-5">
              <ApplyBlockEditor :key="applyBlockKey(state.selection)" :block="state.selection" />
            </div>
          </section>
          <div v-else class="flex shrink-0 flex-wrap items-center justify-center gap-2.5 border-t border-card-line bg-surface px-4 py-2.5">
            <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="showsDesign = true">{{ APPLY_DESIGN }}</button>
            <button v-if="isCv" type="button" :class="APPLY_SECONDARY_BUTTON" @click="showsContent = true">{{ APPLY_CONTENT }}</button>
            <button v-else type="button" :class="APPLY_SECONDARY_BUTTON" @click="studio.addParagraph()">
              <LayoutPaveIcon name="plus" class="size-3.5" />
              {{ APPLY_PARAGRAPH }}
            </button>
            <button type="button" :class="APPLY_PRIMARY_BUTTON" :disabled="isAylaWriting" :aria-busy="isAylaWriting" @click="write">
              <LayoutAylaGlyph class="h-3.5 w-3" />
              {{ isAylaWriting ? APPLY_AYLA_WRITING : isCv ? APPLY_AYLA_PROFILE : APPLY_AYLA_LETTER }}
            </button>
          </div>
        </template>
      </div>
    </div>

    <VaultSheet v-model:open="showsDesign" :title="APPLY_DESIGN" width="narrow">
      <ApplyDesignPanel />
      <template #footer>
        <button type="button" :class="APPLY_PRIMARY_BUTTON" class="w-full" @click="showsDesign = false">{{ APPLY_DONE }}</button>
      </template>
    </VaultSheet>

    <VaultSheet v-model:open="showsContent" :title="APPLY_CONTENT">
      <div class="flex flex-col items-start gap-5">
        <p class="text-sm text-subtle">{{ APPLY_WHAT_GOES_IN_EDITOR }}</p>
        <p v-if="state.isProposing" role="status" class="text-xs font-medium text-subtle">{{ APPLY_PROPOSING }}</p>
        <ApplyPageCounter v-else :pages="state.pages" @fit="studio.fitOnOnePage()" />
        <ApplyCoverageCard class="w-full" />
        <ApplyContentList class="w-full" />
        <button type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" :disabled="state.isProposing" @click="studio.propose()">{{ APPLY_BACK_TO_PROPOSAL }}</button>
        <button type="button" :class="APPLY_SECONDARY_BUTTON" @click="openQuestions">
          <LayoutAylaGlyph class="h-3.5 w-3" />
          {{ APPLY_ASK_ON }}
        </button>
      </div>
      <template #footer>
        <button type="button" :class="APPLY_PRIMARY_BUTTON" class="w-full" @click="showsContent = false">{{ APPLY_DONE }}</button>
      </template>
    </VaultSheet>

    <VaultSheet v-model:open="showsQuestions" :title="APPLY_QUESTIONS_TITLE">
      <div class="flex flex-col gap-4">
        <p class="text-sm text-subtle">{{ APPLY_QUESTIONS_HINT }}</p>
        <p v-if="state.isAsking" role="status" class="py-6 text-center text-sm text-subtle">{{ APPLY_ASKING }}</p>
        <p v-else-if="state.questionsProblem" role="alert" class="rounded-xl bg-status-pending-surface p-3 text-sm text-status-pending">{{ state.questionsProblem }}</p>
        <p v-else-if="!state.questions.some((question) => question.state.kind !== 'skipped')" class="py-6 text-center text-sm text-subtle">{{ APPLY_NO_QUESTIONS }}</p>
        <ul v-else class="flex flex-col gap-3">
          <ApplyQuestionCard v-for="question in state.questions" :key="question.id" :question="question" />
        </ul>
        <button v-if="!state.isAsking" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2 self-start" @click="studio.askQuestions()">{{ APPLY_ASK_ON }}</button>
      </div>
      <template #footer>
        <button type="button" :class="APPLY_PRIMARY_BUTTON" class="w-full" @click="showsQuestions = false">{{ APPLY_DONE }}</button>
      </template>
    </VaultSheet>

    <ApplyMeasurer />
    <ApplyPrint ref="print" />
  </div>
</template>
