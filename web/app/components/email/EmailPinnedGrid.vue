<script setup lang="ts">
import type { EmailThread } from '#shared/types/email';
import type { PaveMenuItem } from '~/types/menu';

// Pinned conversations at the top of Berichten, as in Messages (iOS EmailPinnedGrid): big photos with the name under
// them, a dot while there is something new. The … on a tile unpins or deletes it.
defineProps<{ threads: EmailThread[]; selectedId: string | null }>();
const emit = defineEmits<{ open: [id: string]; unpin: [id: string]; delete: [id: string] }>();

const items: PaveMenuItem[] = [
  { id: 'unpin', label: EMAIL_UNPIN, icon: 'IconBookmarkSolid' },
  { id: 'delete', label: EMAIL_DELETE, icon: 'IconTrash', isDanger: true },
];
</script>

<template>
  <ul class="grid grid-cols-3 gap-x-2 gap-y-3 px-1 pb-2 pt-1" :aria-label="EMAIL_PINNED">
    <li v-for="thread in threads" :key="thread.id" class="group relative">
      <button
        type="button"
        :aria-current="selectedId === thread.id ? 'true' : undefined"
        :class="selectedId === thread.id ? 'bg-tint' : 'hover:bg-surface'"
        class="flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2 focus-visible:outline-2 focus-visible:outline-brand"
        @click="emit('open', thread.id)"
      >
        <span class="relative">
          <EmailAvatarStack :people="participants(thread).slice(0, 2)" :size="56" />
          <span v-if="isThreadUnread(thread)" class="absolute -left-0.5 -top-0.5 size-3.5 rounded-full bg-brand ring-2 ring-white">
            <span class="sr-only">{{ NOTIFICATIONS_UNREAD }}</span>
          </span>
        </span>
        <span translate="no" :class="isThreadUnread(thread) ? 'font-semibold' : 'font-medium'" class="w-full truncate text-center text-xs text-heading">
          {{ participantNames(thread) }}
        </span>
        <span v-if="threadSubject(thread)" translate="no" class="-mt-1 w-full truncate text-center text-[0.6875rem] text-subtle">{{ threadSubject(thread) }}</span>
      </button>
      <PaveMenu
        :items="items"
        :label="EMAIL_MORE"
        class="absolute right-0 top-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
        @select="emit($event === 'unpin' ? 'unpin' : 'delete', thread.id)"
      >
        <span class="flex size-7 items-center justify-center rounded-full bg-white text-subtle shadow-sm hover:text-heading">
          <PaveAssetIcon name="IconEllipsis" class="size-3.5" />
        </span>
      </PaveMenu>
    </li>
  </ul>
</template>
