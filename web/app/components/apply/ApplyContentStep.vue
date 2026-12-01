<script setup lang="ts">
// The second step: what goes on the CV. Ayla's proposal for this vacancy is already ticked, with the reason per piece
// of evidence and how long the CV gets; then how to begin, with Ayla or yourself (iOS ApplicationContentView).
const emit = defineEmits<{ begin: [withAyla: boolean] }>();
defineProps<{ isBeginning: boolean }>();

const studio = useApplicationStudio();
const account = useAccount();
const pages = ref(1);
</script>

<template>
  <div v-if="studio.state.value.shown && studio.draft.value" class="mx-auto flex w-full max-w-170 flex-col gap-6">
    <div class="flex items-start gap-4">
      <div class="w-26 shrink-0">
        <ApplyPagePreview :draft="studio.state.value.shown" document="cv" :photo="account.state.value.avatarUrl" :verified="studio.verified.value" @pages="pages = $event" />
      </div>
      <div class="flex min-w-0 flex-col items-start gap-2">
        <h2 class="font-heading text-xl font-semibold text-heading">{{ APPLY_WHAT_GOES_IN }}</h2>
        <p class="text-sm font-medium text-subtle">{{ applyWhatGoesInHint(studio.draft.value.vacancy) }}</p>
        <p v-if="studio.state.value.isProposing" role="status" class="text-xs font-medium text-subtle">{{ APPLY_PROPOSING }}</p>
        <ApplyPageCounter v-else :pages="pages" @fit="studio.fitOnOnePage()" />
        <button v-if="!studio.state.value.isProposal && !studio.state.value.isProposing" type="button" :class="APPLY_LINK_BUTTON" class="-ml-2" @click="studio.propose()">
          {{ APPLY_BACK_TO_PROPOSAL }}
        </button>
      </div>
    </div>

    <ApplyCoverageCard />
    <ApplyContentList />
    <ApplyFocusField />

    <div class="sticky bottom-0 z-20 -mx-4 border-t border-card-line bg-surface px-4 py-3">
      <div class="flex w-full flex-col gap-2">
        <div class="flex flex-col-reverse gap-2.5 sm:flex-row">
          <button type="button" :class="APPLY_SECONDARY_BUTTON" class="flex-1" :disabled="isBeginning || studio.state.value.isProposing" @click="emit('begin', false)">{{ APPLY_FILL_YOURSELF }}</button>
          <button type="button" :class="APPLY_PRIMARY_BUTTON" class="flex-1" :disabled="isBeginning || studio.state.value.isProposing" @click="emit('begin', true)">
            <LayoutAylaGlyph class="h-3.5 w-3" />
            {{ APPLY_AYLA_FILLS }}
          </button>
        </div>
        <p class="text-center text-xs text-subtle">{{ applyAylaUses(studio.itemsForAyla.value.length) }}</p>
      </div>
    </div>
  </div>
</template>
