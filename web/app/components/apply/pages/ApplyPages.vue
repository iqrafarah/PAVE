<script setup lang="ts">
import type { ApplyBlock, ApplyDocument, ApplyDraft } from '~/types/apply';
import type { PageLayout, PageRect } from '~/utils/apply/applyPageFlow';

// The CV or the letter on real A4 pages, in the chosen design (iOS ApplicationPages). The document is laid out once as
// one long sheet; `layoutPages` cuts it between its blocks, per column, and every page shows its part. The same
// component is the editor, the gallery card and the pdf, so what you see is what you download.
const props = withDefaults(
  defineProps<{
    draft: ApplyDraft;
    document: ApplyDocument;
    photo?: string | null;
    verified?: Set<string>;
    // Every page under the other, or the first page only.
    showsAll?: boolean;
    // The room between two pages, in points of the page.
    gap?: number;
    // How large the pages are drawn; 1 is one CSS pixel per point.
    scale?: number;
    isEditing?: boolean;
    selection?: ApplyBlock | null;
    writing?: ApplyBlock | null;
    isWritingLetter?: boolean;
    writingEntries?: string[];
    hasShadow?: boolean;
  }>(),
  { photo: null, verified: () => new Set<string>(), gap: 20, scale: 1, selection: null, writing: null, writingEntries: () => [] },
);

const emit = defineEmits<{ select: [block: ApplyBlock]; pages: [count: number] }>();

// Drawn inside the loop over the pages, so Vue hands it over as a list of one.
const sheetRefs = useTemplateRef<HTMLElement[]>('sheet');
const sheetRef = computed(() => sheetRefs.value?.[0] ?? null);
const rootRef = useTemplateRef<HTMLElement>('root');
const layout = shallowRef<PageLayout>({ pages: 1, slices: [], pieces: [] });
const panelStyles = shallowRef<{ fill: string; radius: number }[]>([]);

provide(APPLY_PAGE_KEY, {
  draft: computed(() => props.draft),
  photo: computed(() => (props.draft.showsPhoto && props.document === 'cv' ? props.photo : null)),
  isEditing: computed(() => props.isEditing),
  verified: computed(() => props.verified),
  selection: computed(() => props.selection),
  isWriting(block) {
    if (applySameBlock(props.writing, block)) return true;
    if (props.isWritingLetter && ['salutation', 'closing', 'paragraph'].includes(block.kind)) return true;
    return block.kind === 'entry' && props.writingEntries.includes(block.id);
  },
  select: (block) => emit('select', block),
});

const theme = computed(() => applyThemeStyle(props.draft));
const margins = computed(() => applyPageMargins(props.draft.template, props.document));
const pageNumbers = computed(() => Array.from({ length: props.showsAll ? layout.value.pages : 1 }, (_, index) => index));
const totalHeight = computed(() => pageNumbers.value.length * APPLY_PAGE.height + (pageNumbers.value.length - 1) * props.gap);
/** The parts of the first page that a full column left for the next page: paper again, over what moved. */
const moved = computed(() =>
  layout.value.slices
    .filter((slice) => slice.page === 0 && slice.to < APPLY_PAGE.height)
    .map((slice) => ({ x: slice.x, y: slice.to, width: slice.width, height: APPLY_PAGE.height - slice.to })),
);
const showsNote = computed(() => props.document === 'cv' && applyShowsTick(props.draft, props.verified));
const noteStyle = computed(() => ({ left: `${applyNoteLeading(props.draft.template)}px`, top: `${APPLY_PAGE.height - Math.min(margins.value.bottom, 40) + 8}px` }));

function piecesOn(page: number) {
  return layout.value.pieces
    .filter((piece) => piece.page === page)
    .map((piece) => {
      const look = panelStyles.value[piece.panel];
      return { left: `${piece.frame.x}px`, top: `${piece.frame.y}px`, width: `${piece.frame.width}px`, height: `${piece.frame.height}px`, background: look?.fill, borderRadius: `${look?.radius ?? 0}px` };
    });
}

function slicesOn(page: number) {
  return layout.value.slices.filter((slice) => slice.page === page);
}

/** Reads where every column, block and tile is on the long sheet and cuts it into pages. */
function measure() {
  const sheet = sheetRef.value;
  if (!sheet) return layout.value.pages;
  const base = sheet.getBoundingClientRect();
  if (!base.width) return layout.value.pages;
  const ratio = base.width / APPLY_PAGE.width;
  const frame = (element: Element): PageRect => {
    const rect = element.getBoundingClientRect();
    return { x: (rect.left - base.left) / ratio, y: (rect.top - base.top) / ratio, width: rect.width / ratio, height: rect.height / ratio };
  };
  const regions = [...sheet.querySelectorAll('[data-page-region]')].map(frame);
  const blocks = [...sheet.querySelectorAll('[data-page-block]')].map((element) => ({ frame: frame(element), keepsWithNext: element.hasAttribute('data-page-keep') }));
  const panelElements = [...sheet.querySelectorAll<HTMLElement>('[data-page-panel]')];
  const panels = panelElements.map((element) => ({ frame: frame(element), padding: Number(element.dataset.padding) || 0 }));
  const next = layoutPages(regions, blocks, panels, APPLY_PAGE, margins.value.top, margins.value.bottom);
  const styles = panelElements.map((element) => ({ fill: element.dataset.fill ?? '#fff', radius: Number(element.dataset.radius) || 0 }));
  if (JSON.stringify(styles) !== JSON.stringify(panelStyles.value)) panelStyles.value = styles;
  if (JSON.stringify(next) !== JSON.stringify(layout.value)) layout.value = next;
  return next.pages;
}

/**
 * Every block is drawn once: on the first page's sheet when it stays there, otherwise on the copy of its column on a
 * following page. What is not drawn is hidden outright and not only cut off, so the keyboard and a screen reader meet
 * each block once, and a pdf holds the text once.
 */
function showBlocksOnce() {
  const sheet = sheetRef.value;
  const root = rootRef.value;
  if (!sheet || !root) return;
  const base = sheet.getBoundingClientRect();
  if (!base.width) return;
  const ratio = base.width / APPLY_PAGE.width;
  const slices = layout.value.slices;
  const homes = [...sheet.querySelectorAll<HTMLElement>('[data-page-block]')].map((block) => {
    const rect = block.getBoundingClientRect();
    const x = (rect.left + rect.width / 2 - base.left) / ratio;
    const y = (rect.top + rect.height / 2 - base.top) / ratio;
    const home = slices.findIndex((slice) => x >= slice.x && x <= slice.x + slice.width && y >= slice.from && y < slice.to);
    block.toggleAttribute('data-page-off', home >= 0 && slices[home]!.page > 0);
    return home;
  });
  for (const copy of root.querySelectorAll<HTMLElement>('[data-page-copy]')) {
    const mine = Number(copy.dataset.pageCopy);
    copy.querySelectorAll<HTMLElement>('[data-page-block]').forEach((block, index) => block.toggleAttribute('data-page-on', homes[index] === mine));
  }
}

let observer: ResizeObserver | null = null;

async function remeasure() {
  await nextTick();
  measure();
  await nextTick();
  showBlocksOnce();
}

/** The number of pages of what is drawn now, once the page has been laid out. */
async function measured() {
  await nextTick();
  const pages = measure();
  await nextTick();
  showBlocksOnce();
  return pages;
}

watch(() => [props.draft, props.document, props.photo, props.isEditing, props.verified], remeasure, { deep: true });
watch(() => layout.value.pages, (pages) => emit('pages', pages), { immediate: true });

onMounted(() => {
  void remeasure();
  if (sheetRef.value) {
    // Text that is laid out again (a typeface that arrives late) changes where the blocks are.
    observer = new ResizeObserver(() => void remeasure());
    observer.observe(sheetRef.value);
  }
  void document.fonts?.ready.then(remeasure);
});
onBeforeUnmount(() => observer?.disconnect());

defineExpose({ measured });
</script>

<template>
  <div class="relative shrink-0" :style="{ width: `${APPLY_PAGE.width * scale}px`, height: `${totalHeight * scale}px` }">
    <div
      ref="root"
      class="ap-root absolute left-0 top-0 origin-top-left"
      :style="{ ...theme, width: `${APPLY_PAGE.width}px`, height: `${totalHeight}px`, transform: `scale(${scale})` }"
    >
      <section
        v-for="page in pageNumbers"
        :key="page"
        class="ap-page"
        :class="{ 'ap-page-shadow': hasShadow }"
        :style="{ top: `${page * (APPLY_PAGE.height + gap)}px` }"
        :aria-label="showsAll && layout.pages > 1 ? applyPageOf(page + 1, layout.pages) : undefined"
      >
        <ApplyPaper :draft="draft" :document="document" :page="page" />
        <span v-for="(piece, index) in piecesOn(page)" :key="index" class="absolute" :style="piece" aria-hidden="true" />

        <template v-if="page === 0">
          <!-- The long sheet, held to the first page: it is that page, and it says where every block is. -->
          <div ref="sheet" class="ap-sheet absolute left-0 top-0">
            <ApplyCvSheet v-if="document === 'cv'" />
            <ApplyLetterSheet v-else />
          </div>
          <div v-for="(rect, index) in moved" :key="`moved-${index}`" class="absolute overflow-hidden" :style="{ left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px` }" aria-hidden="true">
            <div class="absolute" :style="{ left: `${-rect.x}px`, top: `${-rect.y}px`, width: `${APPLY_PAGE.width}px`, height: `${APPLY_PAGE.height}px` }">
              <ApplyPaper :draft="draft" :document="document" :page="0" />
              <span v-for="(piece, pieceIndex) in piecesOn(0)" :key="pieceIndex" class="absolute" :style="piece" />
            </div>
          </div>
        </template>
        <template v-else>
          <!-- A following page: per column the part of the long sheet that belongs on it. -->
          <div
            v-for="slice in slicesOn(page)"
            :key="`${slice.region}-${slice.from}`"
            :data-page-copy="layout.slices.indexOf(slice)"
            class="absolute overflow-hidden"
            :style="{ left: `${slice.x}px`, top: `${slice.top}px`, width: `${slice.width}px`, height: `${slice.to - slice.from}px` }"
          >
            <div class="ap-sheet absolute" :style="{ left: `${-slice.x}px`, top: `${-slice.from}px` }">
              <ApplyCvSheet v-if="document === 'cv'" />
              <ApplyLetterSheet v-else />
            </div>
          </div>
        </template>

        <!-- At the foot of the last page of a CV with a tick on it: what the tick means. -->
        <p v-if="showsNote && page === layout.pages - 1" class="ap-c-muted absolute flex items-center gap-[4px] whitespace-nowrap text-[7.5px]" :style="{ ...noteStyle, fontFamily: 'var(--ap-body)' }">
          <ApplyPageIcon name="checkBadge" :size="8.5" class="ap-c-accent" />
          {{ APPLY_VERIFIED_NOTE }}
        </p>
      </section>
    </div>
  </div>
</template>

<style>
.ap-page {
  position: absolute;
  left: 0;
  width: 595px;
  height: 842px;
  overflow: hidden;
  background: #fff;
}
.ap-page-shadow {
  box-shadow: 0 5px 14px rgb(0 0 0 / 0.1);
}
.ap-sheet {
  width: 595px;
  font-family: var(--ap-body);
  font-size: 9px;
  font-style: normal;
  font-weight: 400;
  letter-spacing: normal;
  line-height: 1.22;
  text-align: left;
  color: var(--ap-ink);
  -webkit-font-smoothing: antialiased;
}
.ap-c-ink { color: var(--ap-ink); }
.ap-c-muted { color: var(--ap-muted); }
.ap-c-accent { color: var(--ap-accent); }
.ap-c-dark { color: var(--ap-dark); }
.ap-c-tint { color: var(--ap-tint); }
.ap-bg-ink { background: var(--ap-ink); }
.ap-bg-accent { background: var(--ap-accent); }
.ap-bg-dark { background: var(--ap-dark); }
.ap-bg-tint { background: var(--ap-tint); }
.ap-bg-white { background: #fff; }
.ap-f-display { font-family: var(--ap-display); }
.ap-f-heading { font-family: var(--ap-heading); }
.ap-f-mono { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
.ap-ring { border: 1px solid var(--ap-accent); }
.ap-ring-tint { box-shadow: 0 0 0 1.5px var(--ap-tint); }
.ap-slant { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - 34px)); }

.ap-block {
  position: relative;
  cursor: pointer;
  outline: none;
  transition: opacity 0.3s ease-in-out;
}
.ap-block::before {
  content: "";
  position: absolute;
  inset: -4px;
  border: 1.2px solid transparent;
  border-radius: 4px;
  pointer-events: none;
  transition: background-color 0.15s ease-out, border-color 0.15s ease-out;
}
.ap-block:hover::before {
  background: color-mix(in srgb, var(--ap-accent) 5%, transparent);
}
.ap-block-selected::before,
.ap-block-selected:hover::before {
  border-color: var(--ap-accent);
  background: color-mix(in srgb, var(--ap-accent) 6%, transparent);
}
.ap-block:focus-visible::before {
  border-color: var(--ap-accent);
  border-style: dashed;
}
.ap-block-dark:hover::before { background: rgb(255 255 255 / 0.06); }
.ap-block-dark.ap-block-selected::before,
.ap-block-dark:focus-visible::before {
  border-color: #fff;
  background: rgb(255 255 255 / 0.06);
}
.ap-block-writing { opacity: 0.35; }
[data-page-off],
[data-page-copy] .ap-sheet { visibility: hidden; }
[data-page-copy] [data-page-on] { visibility: visible; }
</style>
