<script setup lang="ts">
import type { ApplyDocument, ApplyDraft } from '~/types/apply';

// Makes the pdf of a CV or a letter out of sight, from the same pages as the editor (iOS ApplicationPDF.file), for a
// share that takes them along. The photo goes on the CV only when the application shows it.
const account = useAccount();
const vault = useVault();
const making = shallowRef<{ draft: ApplyDraft; document: ApplyDocument } | null>(null);
const pages = useTemplateRef<{ measured: () => Promise<number> }>('pagesRef');
const holder = useTemplateRef<HTMLElement>('holderRef');

const verified = computed(() => (making.value ? applyVerifiedEntries(making.value.draft, vault.state.value.items) : new Set<string>()));

async function make(draft: ApplyDraft, document: ApplyDocument): Promise<Blob> {
  making.value = { draft, document };
  try {
    await nextTick();
    await window.document.fonts?.ready;
    const count = (await pages.value?.measured()) ?? 1;
    await nextTick();
    const element = holder.value?.firstElementChild as HTMLElement | null;
    if (!element) throw new Error('No pages');
    return await applyPdfFile(element, count, APPLY_PAGE.width, APPLY_PAGE.height);
  } finally {
    making.value = null;
  }
}

defineExpose({ make });
</script>

<template>
  <Teleport to="body">
    <div v-if="making" ref="holderRef" class="pointer-events-none fixed left-[-10000px] top-0" aria-hidden="true">
      <ApplyPages ref="pagesRef" :draft="making.draft" :document="making.document" :photo="account.state.value.avatarUrl" :verified="verified" shows-all :gap="0" />
    </div>
  </Teleport>
</template>
