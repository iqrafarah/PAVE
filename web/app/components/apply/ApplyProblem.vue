<script setup lang="ts">
// What went wrong with the application that is open (Ayla could not write, the vault could not be kept), said once and
// put away by the user.
const studio = useApplicationStudio();
</script>

<template>
  <div v-if="studio.state.value.problem" role="alert" class="flex items-start gap-3 rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
    <p class="min-w-0 flex-1"><span class="font-semibold">{{ APPLY_SOMETHING_WRONG }}.</span> {{ studio.state.value.problem }}</p>
    <button
      type="button"
      :aria-label="APPLY_CLOSE"
      :title="APPLY_CLOSE"
      class="flex size-7 shrink-0 items-center justify-center rounded-field hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-brand"
      @click="studio.state.value.problem = null"
    >
      <PaveAssetIcon name="IconXMark" class="size-3.5" />
    </button>
  </div>
</template>
