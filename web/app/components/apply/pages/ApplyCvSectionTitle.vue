<script setup lang="ts">
import type { ApplyPageIconName } from '~/utils/apply/applyIcons';

import type { ApplyTitleStyle } from '~/types/apply';

// The title of a part of the CV or letter, in the style of the design (iOS CVSectionTitle).
defineProps<{ title: string; look: ApplyTitleStyle; icon?: ApplyPageIconName; onDark?: boolean }>();
</script>

<template>
  <div class="w-full" role="heading" aria-level="2">
    <div v-if="look === 'caps'" class="flex flex-col gap-[5px]">
      <span class="ap-f-heading text-[9.5px] font-bold uppercase tracking-[1.6px]" :class="onDark ? 'text-white' : 'ap-c-accent'">{{ title }}</span>
      <span class="h-[0.8px] opacity-35" :class="onDark ? 'ap-bg-white' : 'ap-bg-accent'" />
    </div>
    <div v-else-if="look === 'serif'" class="flex flex-col items-start gap-[6px]">
      <span class="ap-f-heading text-[15px] font-semibold" :class="onDark ? 'text-white' : 'ap-c-ink'">{{ title }}</span>
      <span class="ap-bg-accent h-[2.5px] w-[26px] rounded-full" />
    </div>
    <span v-else-if="look === 'pill'" class="ap-f-heading ap-bg-accent inline-block rounded-full px-[12px] py-[4px] text-[10.5px] font-bold text-white">{{ title }}</span>
    <div v-else-if="look === 'icon'" class="flex items-center gap-[9px]">
      <span class="flex size-[22px] shrink-0 items-center justify-center rounded-full" :class="onDark ? 'ap-c-dark ap-bg-white' : 'ap-bg-accent text-white'">
        <ApplyPageIcon :name="icon ?? 'user'" :size="11" />
      </span>
      <span class="ap-f-heading text-[10px] font-bold uppercase tracking-[1.2px]" :class="onDark ? 'text-white' : 'ap-c-ink'">{{ title }}</span>
    </div>
    <span v-else-if="look === 'quiet'" class="ap-f-heading block text-[8.5px] font-semibold uppercase tracking-[2.4px]" :class="onDark ? 'text-white/70' : 'ap-c-muted'">{{ title }}</span>
    <div v-else-if="look === 'centered'" class="flex items-center gap-[12px]">
      <span class="ap-bg-accent h-[0.8px] flex-1 opacity-40" />
      <span class="ap-f-heading whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-[3px]" :class="onDark ? 'text-white' : 'ap-c-dark'">{{ title }}</span>
      <span class="ap-bg-accent h-[0.8px] flex-1 opacity-40" />
    </div>
    <div v-else class="flex items-center gap-[8px]">
      <span class="ap-bg-accent h-[13px] w-[5px] rotate-[18deg]" />
      <span class="ap-f-heading text-[10.5px] font-extrabold uppercase tracking-[0.8px]" :class="onDark ? 'text-white' : 'ap-c-dark'">{{ title }}</span>
    </div>
  </div>
</template>
