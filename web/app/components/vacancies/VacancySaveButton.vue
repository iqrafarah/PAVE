<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// The bookmark in the corner of a vacancy (iOS VacancySaveButton): keeps it in your account, or lets it go.
const props = defineProps<{
  vacancy: Vacancy;
}>();

const saved = useSavedVacancies();
const isSaved = computed(() => saved.isSaved(props.vacancy));
</script>

<template>
  <button
    type="button"
    :aria-pressed="isSaved"
    :title="isSaved ? VACANCY_SAVED_LABEL : VACANCY_SAVE"
    class="flex size-10 items-center justify-center rounded-full text-brand hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand"
    @click.stop="saved.toggle(vacancy)"
  >
    <PaveAssetIcon :name="isSaved ? 'IconBookmarkSolid' : 'IconBookmarkOutline'" class="size-5" />
    <span class="sr-only">{{ isSaved ? VACANCY_SAVED_LABEL : VACANCY_SAVE }}: {{ vacancy.title }}</span>
  </button>
</template>
