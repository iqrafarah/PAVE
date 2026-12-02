<script setup lang="ts">
// "Vraag Ayla" on a vacancy (iOS VacancyAskButton): Ayla's own logo, never sparkles.
defineProps<{
  label?: string;
}>();

const emit = defineEmits<{
  ask: [];
}>();
</script>

<template>
  <button
    type="button"
    class="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    @click.stop="emit('ask')"
  >
    <LayoutAylaGlyph class="h-3.5 w-3 text-brand" />
    {{ label ?? VACANCY_ASK_BUTTON }}
  </button>
</template>
