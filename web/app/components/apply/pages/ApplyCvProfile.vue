<script setup lang="ts">
import type { ApplyTitleStyle } from '~/types/apply';

// The profile at the top of the CV; while editing an empty one says what goes there (iOS CVProfileBlock).
defineProps<{ titleLook: ApplyTitleStyle }>();

const { cv, isEditing } = useApplyPage();
</script>

<template>
  <ApplyPageBlock v-if="cv.profile || isEditing" :block="{ kind: 'profile' }" :label="APPLY_PROFILE_HEADING">
    <div class="flex flex-col gap-[9px]">
      <ApplyCvSectionTitle :title="APPLY_PROFILE_HEADING" :look="titleLook" icon="user" />
      <p class="whitespace-pre-line break-words text-[9.5px] leading-[1.5]" :class="cv.profile ? 'ap-c-ink' : 'ap-c-muted italic'" :translate="cv.profile ? 'no' : undefined">{{ cv.profile || APPLY_PROFILE_HINT }}</p>
    </div>
  </ApplyPageBlock>
</template>
