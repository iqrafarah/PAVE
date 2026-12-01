<script setup lang="ts">
import type { ApplyDocument } from '~/types/apply';

// The CV or the letter as a pdf, drawn from the same pages as the editor, one A4 page each (iOS ApplicationPDF). The
// browser makes the pdf: its print window opens on these pages alone, where "Opslaan als pdf" keeps it.
const PRINTING_CLASS = 'apply-printing';

const studio = useApplicationStudio();
const account = useAccount();
const printing = ref<ApplyDocument | null>(null);
const pages = useTemplateRef<{ measured: () => Promise<number> }>('pagesRef');

async function print(document: ApplyDocument) {
  const draft = studio.draft.value;
  if (!draft || printing.value) return;
  studio.settle();
  printing.value = document;
  await nextTick();
  await window.document.fonts?.ready;
  await pages.value?.measured();
  await nextTick();

  // The paper is the page: no margins and no header or footer of the browser around it.
  const paper = window.document.createElement('style');
  paper.textContent = '@page { size: A4; margin: 0; }';
  window.document.head.append(paper);
  const title = window.document.title;
  window.document.title = applyPdfName(document, draft.cv.name, draft.vacancy.company);
  window.document.documentElement.classList.add(PRINTING_CLASS);
  const done = () => {
    window.document.documentElement.classList.remove(PRINTING_CLASS);
    window.document.title = title;
    paper.remove();
    printing.value = null;
  };
  window.addEventListener('afterprint', done, { once: true });
  window.print();
}

defineExpose({ print });
</script>

<template>
  <Teleport to="body">
    <div v-if="printing && studio.draft.value" class="apply-print" aria-hidden="true">
      <ApplyPages ref="pagesRef" :draft="studio.draft.value" :document="printing" :photo="account.state.value.avatarUrl" :verified="studio.verified.value" shows-all :gap="0" />
    </div>
  </Teleport>
</template>

<style>
.apply-print {
  position: fixed;
  left: -10000px;
  top: 0;
  visibility: hidden;
}

@media print {
  html.apply-printing,
  html.apply-printing body {
    height: auto !important;
    overflow: visible !important;
    background: #fff !important;
  }
  html.apply-printing body > *:not(.apply-print) {
    display: none !important;
  }
  html.apply-printing .apply-print {
    position: static;
    visibility: visible;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  html.apply-printing .apply-print > div,
  html.apply-printing .apply-print .ap-root {
    position: static !important;
    width: auto !important;
    height: auto !important;
    transform: none !important;
  }
  /* A page is laid out at 595 by 842 points and drawn as large as A4 allows (297 mm high), each on its own sheet. */
  html.apply-printing .apply-print .ap-page {
    position: relative !important;
    top: auto !important;
    transform: scale(calc(296.9 / 25.4 * 96 / 842));
    transform-origin: top left;
    margin: 0 auto calc(297mm - 842px) 0;
    break-after: page;
  }
  html.apply-printing .apply-print .ap-page:last-child {
    margin-bottom: 0;
    break-after: auto;
  }
}
</style>
