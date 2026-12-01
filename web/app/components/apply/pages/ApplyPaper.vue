<script setup lang="ts">
import type { ApplyDocument, ApplyDraft } from '~/types/apply';

// The paper of one page, behind the content: white, with what a design runs down every page (the side column of Salie
// and Nacht, the soft ground of Tegel, the line of Lijn's letter) (iOS ApplicationPaper).
const props = defineProps<{ draft: ApplyDraft; document: ApplyDocument; page: number }>();

const kind = computed(() => `${props.document}-${props.draft.template}`);
const sheetTop = computed(() => (props.page === 0 ? 28 + APPLY_LETTER_BLOCK_HEADER + 12 : 28));
</script>

<template>
  <div class="absolute inset-0 ap-bg-white" aria-hidden="true">
    <span v-if="kind === 'cv-sage'" class="ap-bg-tint absolute inset-y-0 left-0" :style="{ width: `${APPLY_SAGE_SIDE}px` }" />
    <span v-else-if="kind === 'cv-night'" class="ap-bg-dark absolute inset-y-0 left-0" :style="{ width: `${APPLY_NIGHT_SIDE}px` }" />
    <span v-else-if="kind === 'cv-block'" class="ap-bg-tint absolute inset-0" />
    <span v-else-if="kind === 'letter-sage'" class="ap-bg-tint absolute inset-y-0 left-0 w-[18px]" />
    <span v-else-if="kind === 'letter-line'" class="ap-bg-accent absolute inset-y-0 left-[40px] w-[1.5px] opacity-35" />
    <template v-else-if="kind === 'letter-block'">
      <!-- A white sheet on the soft page, under the tile with the name on the first page. -->
      <span class="ap-bg-tint absolute inset-0" />
      <span class="absolute inset-x-[28px] bottom-[28px] rounded-[14px] ap-bg-white" :style="{ top: `${sheetTop}px` }" />
    </template>
  </div>
</template>
