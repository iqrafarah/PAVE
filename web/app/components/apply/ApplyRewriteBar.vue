<script setup lang="ts">
import type { ApplyBlock, ApplyRewrite } from '~/types/apply';

// Ayla writes a block again: shorter, stronger for this vacancy, in English, more formal or more personal. What it
// said before can come back once (iOS ApplicationRewriteBar).
const props = defineProps<{ block: ApplyBlock }>();

const REWRITES: ApplyRewrite[] = ['shorter', 'stronger', 'english', 'formal', 'personal'];

const studio = useApplicationStudio();
const groupId = useId();
const isWriting = computed(() => applySameBlock(studio.state.value.writing, props.block));
const isBusy = computed(() => studio.state.value.writing !== null);
const hasText = computed(() => Boolean(studio.textOf(props.block)?.trim()));
const canUndo = computed(() => applySameBlock(studio.state.value.before?.block ?? null, props.block));
</script>

<template>
  <div class="flex flex-col items-start gap-2.5">
    <p :id="groupId" class="flex items-center gap-1.5 text-sm font-semibold text-heading" role="status">
      <LayoutAylaGlyph class="h-3.5 w-3 text-brand" />
      {{ isWriting ? APPLY_AYLA_WRITING : APPLY_AYLA_WRITES }}
    </p>
    <div role="group" :aria-labelledby="groupId" class="flex flex-wrap gap-2" :class="isBusy ? 'opacity-50' : ''">
      <button v-for="how in REWRITES" :key="how" type="button" :disabled="isBusy || !hasText" :class="applyChip(false)" class="disabled:opacity-60" @click="studio.rewrite(block, how)">
        {{ APPLY_REWRITE_NAMES[how] }}
      </button>
    </div>
    <button v-if="canUndo" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" @click="studio.undoAyla()">{{ APPLY_UNDO }}</button>
  </div>
</template>
