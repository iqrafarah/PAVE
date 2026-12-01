<script setup lang="ts">
// The pages on their canvas: scaled to the room there is, each floating with a soft shadow, and every block to click
// and change. A document longer than A4 goes on on a next page (iOS ApplicationCanvas).
const PAGE_GAP = 20;
const SIDE_ROOM = 32;

const studio = useApplicationStudio();
const account = useAccount();
const box = useTemplateRef<HTMLElement>('boxRef');
const width = useElementWidth(box);
const pages = ref(1);

const state = computed(() => studio.state.value);
const scale = computed(() => Math.min(1.35, Math.max(0.3, (width.value - SIDE_ROOM) / APPLY_PAGE.width)));

function setPages(count: number) {
  pages.value = count;
  if (state.value.document === 'cv') state.value.pages = count;
}
</script>

<template>
  <!-- A click next to the pages lets go of the chosen block. -->
  <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events -->
  <div ref="boxRef" class="flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-4 pb-6 pt-2" @click="studio.select(null)">
    <slot />
    <ApplyPages
      v-if="width && state.shown"
      :key="state.document"
      :draft="state.shown"
      :document="state.document"
      :photo="account.state.value.avatarUrl"
      :verified="studio.verified.value"
      :scale="scale"
      :gap="PAGE_GAP / scale"
      shows-all
      has-shadow
      is-editing
      :selection="state.selection"
      :writing="state.writing"
      :is-writing-letter="state.isWritingLetter"
      :writing-entries="state.writingEntries"
      @select="studio.select($event)"
      @pages="setPages"
    />
    <!-- One page reads best; said under the pages, where it is in nobody's way. -->
    <div v-if="pages > 1" class="flex max-w-105 flex-col items-center gap-1 text-center">
      <p class="text-xs text-subtle">{{ applyPagesNote(pages, state.document) }}</p>
      <button v-if="state.document === 'cv'" type="button" :disabled="state.isProposing" :class="APPLY_LINK_BUTTON" @click.stop="studio.fitOnOnePage()">{{ APPLY_MAKE_IT_FIT }}</button>
    </div>
  </div>
</template>
