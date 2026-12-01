<script setup lang="ts">
import type { ApplyDocument, ApplyDraft } from '~/types/apply';

// The first page of a CV or a letter, small, as wide as the room it is given: in the gallery, on Mijn sollicitatie and
// next to "Wat komt erin?".
defineProps<{ draft: ApplyDraft; document: ApplyDocument; photo?: string | null; verified?: Set<string> }>();
const emit = defineEmits<{ pages: [count: number] }>();

const box = useTemplateRef<HTMLElement>('boxRef');
const width = useElementWidth(box);
const pages = useTemplateRef<{ measured: () => Promise<number> }>('pagesRef');

defineExpose({ measured: () => pages.value?.measured() ?? Promise.resolve(1) });
</script>

<template>
  <div ref="boxRef" class="relative w-full overflow-hidden rounded-sm ap-bg-white shadow-modal" :style="{ aspectRatio: `${APPLY_PAGE.width} / ${APPLY_PAGE.height}` }" aria-hidden="true">
    <ApplyPages v-if="width" ref="pagesRef" :draft="draft" :document="document" :photo="photo" :verified="verified" :scale="width / APPLY_PAGE.width" @pages="emit('pages', $event)" />
  </div>
</template>
