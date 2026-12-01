<script setup lang="ts">
import type { ProfileShare } from '~/types/share';

// iOS ShareRow: who it is for, what it is, how long it still runs, and whether it was looked at.
const props = defineProps<{ share: ProfileShare; isSelected?: boolean }>();

defineEmits<{ open: [] }>();

const isLive = computed(() => isShareLive(props.share));
const isPaused = computed(() => shareState(props.share) === 'paused');
/** The organisation and what was shared, without repeating the recipient's name. */
const subtitle = computed(() => {
  const organisation = props.share.recipientOrganisation?.trim();
  return [organisation && organisation !== props.share.recipientName ? organisation : null, props.share.title].filter(Boolean).join(' · ');
});
</script>

<template>
  <button
    type="button"
    :aria-current="isSelected ? 'true' : undefined"
    :class="isSelected ? 'bg-surface shadow-[inset_3px_0_0_var(--color-brand)]' : 'hover:bg-surface'"
    class="flex w-full items-center gap-3 px-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
    @click="$emit('open')"
  >
    <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[share.template]" :is-muted="!isLive" />
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span :class="isLive ? 'text-heading' : 'text-subtle'" class="truncate text-sm font-semibold">{{ share.recipientName }}</span>
      <span class="line-clamp-2 text-xs text-subtle">{{ subtitle }}</span>
      <span :class="isPaused ? 'text-warning' : 'text-subtle'" class="text-xs font-medium">{{ shareRemaining(share) }}</span>
      <span v-if="isLive" :class="share.looks.length ? 'text-brand' : 'text-subtle'" class="truncate text-xs">{{ shareLooksLine(share) }}</span>
    </span>
    <PaveAssetIcon name="IconChevronRightSolid" class="size-4.5 shrink-0 text-subtle" />
  </button>
</template>
