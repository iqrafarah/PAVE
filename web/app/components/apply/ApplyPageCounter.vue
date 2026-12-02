<script setup lang="ts">
// How long the CV is with what is on now: one page, or more with a way to make it fit (iOS ApplicationPageCounter).
defineProps<{ pages: number; isBusy?: boolean }>();
const emit = defineEmits<{ fit: [] }>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5">
    <span role="status" class="inline-flex h-8 items-center gap-2 rounded-full border border-card-line bg-white px-3 text-xs font-semibold text-heading">
      <span :class="pages <= 1 ? 'bg-brand' : 'bg-warning'" class="size-2 rounded-full" aria-hidden="true" />
      {{ pages <= 1 ? APPLY_FITS_ONE_PAGE : applyPageCount(pages) }}
    </span>
    <button v-if="pages > 1" type="button" :disabled="isBusy" :class="APPLY_LINK_BUTTON" @click="emit('fit')">{{ APPLY_MAKE_IT_FIT }}</button>
  </div>
</template>
