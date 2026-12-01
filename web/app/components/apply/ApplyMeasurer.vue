<script setup lang="ts">
import type { ApplyDraft } from '~/types/apply';

// Lays a CV out off screen to count its pages, so the proposal can be made to fit on one page before it is shown
// (iOS ApplicationPageMeasure). While it is on the page, the studio measures through it.
const studio = useApplicationStudio();
const account = useAccount();
const candidate = shallowRef<ApplyDraft | null>(null);
const pages = useTemplateRef<{ measured: () => Promise<number> }>('pagesRef');

async function measure(draft: ApplyDraft) {
  candidate.value = draft;
  await nextTick();
  await document.fonts?.ready;
  return (await pages.value?.measured()) ?? 1;
}

onMounted(() => studio.setMeasure(measure));
onBeforeUnmount(() => studio.setMeasure(null));
</script>

<template>
  <div class="pointer-events-none fixed left-[-10000px] top-0 opacity-0" aria-hidden="true" inert>
    <ApplyPages v-if="candidate" ref="pagesRef" :draft="candidate" document="cv" :photo="account.state.value.avatarUrl" />
  </div>
</template>
