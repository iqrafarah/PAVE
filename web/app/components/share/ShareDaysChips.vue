<script setup lang="ts">
import type { ShareDays } from '~/types/share';

// "Hoe lang?": one of the durations, as chips.
defineProps<{ label: string; options?: ShareDays[] }>();

const days = defineModel<ShareDays>({ required: true });
const name = useId();
</script>

<template>
  <fieldset class="flex flex-col gap-2">
    <legend class="mb-2 px-1 text-sm font-semibold text-subtle">{{ label }}</legend>
    <div class="flex flex-wrap gap-2">
      <label
        v-for="option in options ?? SHARE_DAYS"
        :key="option"
        :class="days === option ? 'border-brand bg-brand text-white' : 'border-card-line bg-white text-heading hover:bg-surface'"
        class="flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
      >
        <input v-model="days" type="radio" :name="name" :value="option" class="sr-only" />
        {{ SHARE_DAYS_TITLE(option) }}
      </label>
    </div>
  </fieldset>
</template>
