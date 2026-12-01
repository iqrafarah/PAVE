<script setup lang="ts">
import type { ApplyBlock } from '~/types/apply';

// A part of the page that stays whole when the document is cut into pages. In the editor it can be chosen: an outline
// in the page's colour when it is, and faded while Ayla writes it (iOS applicationBlock).
const props = defineProps<{
  block: ApplyBlock;
  label: string;
  // The outline on a dark surface.
  onDark?: boolean;
}>();

const page = useApplyPage();
const isSelected = computed(() => applySameBlock(page.selection.value, props.block));
const isWriting = computed(() => page.isWriting(props.block));
</script>

<template>
  <div
    v-if="page.isEditing.value"
    data-page-block
    :data-page-tap="applyBlockKey(block)"
    role="button"
    tabindex="0"
    :aria-label="applyBlockLabel(label)"
    :aria-pressed="isSelected"
    class="ap-block"
    :class="{ 'ap-block-selected': isSelected, 'ap-block-writing': isWriting, 'ap-block-dark': onDark }"
    @click.stop="page.select(block)"
    @keydown.enter.prevent="page.select(block)"
    @keydown.space.prevent="page.select(block)"
  >
    <slot />
  </div>
  <div v-else data-page-block><slot /></div>
</template>
