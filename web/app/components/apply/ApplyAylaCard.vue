<script setup lang="ts">
// Ayla writing the profile or the whole letter, and which evidence she uses for it (iOS ApplicationAylaCard).
const studio = useApplicationStudio();

const isCv = computed(() => studio.state.value.document === 'cv');
const isWriting = computed(() => (isCv.value ? studio.state.value.writing?.kind === 'profile' : studio.state.value.isWritingLetter));

function write() {
  if (isCv.value) void studio.writeProfile();
  else void studio.writeLetter();
}
</script>

<template>
  <section :class="APPLY_CARD" class="flex flex-col gap-3 p-4">
    <h3 class="flex items-center gap-2 text-sm font-semibold text-heading">
      <LayoutAylaGlyph class="h-3.5 w-3 text-brand" />
      {{ APPLY_AYLA_WRITES }}
    </h3>
    <p class="text-xs text-subtle">{{ applyAylaUses(studio.itemsForAyla.value.length) }}</p>
    <button type="button" :class="APPLY_PRIMARY_BUTTON" :disabled="isWriting" :aria-busy="isWriting" @click="write">
      {{ isWriting ? APPLY_AYLA_WRITING : isCv ? APPLY_AYLA_PROFILE : APPLY_AYLA_LETTER }}
    </button>
  </section>
</template>
