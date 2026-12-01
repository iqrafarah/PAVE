<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// The bookmark in the corner of a vacancy (iOS VacancySaveButton): keeps it in your account, or lets it go. Kept, the
// filled bookmark lands with a spring over the outline, which fades.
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
    <span class="grid size-5 *:col-start-1 *:row-start-1" aria-hidden="true">
      <Transition name="motion-fade">
        <PaveAssetIcon v-if="!isSaved" name="IconBookmarkOutline" class="size-5" />
      </Transition>
      <Transition name="motion-pop">
        <PaveAssetIcon v-if="isSaved" name="IconBookmarkSolid" class="size-5" />
      </Transition>
    </span>
    <span class="sr-only">{{ isSaved ? VACANCY_SAVED_LABEL : VACANCY_SAVE }}: {{ vacancy.title }}</span>
  </button>
</template>
