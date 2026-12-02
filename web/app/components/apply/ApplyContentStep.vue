<script setup lang="ts">
// The second step: what goes on the CV. Ayla's proposal for this vacancy is already ticked, with the reason per piece
// of evidence and how long the CV gets; the tray under it asks how to begin, with Ayla or yourself (iOS ApplicationContentView).
const studio = useApplicationStudio();
const account = useAccount();
const pages = ref(1);
</script>

<template>
  <div v-if="studio.state.value.shown && studio.draft.value" class="flex w-full flex-col gap-6">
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

  </div>
</template>
