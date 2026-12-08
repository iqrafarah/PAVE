<script setup lang="ts">
import type { EmailThread } from '#shared/types/email';
import type { PaveMenuItem } from '~/types/menu';

// One conversation in Berichten, read as in Messages (iOS NotificationInboxRow.emailRow): their photo with a dot before
// it while unread, who, the subject, the start of the last message, and the time. A lock or a crossed-out bell after the
// name when locked or muted; a locked one shows nothing else. The … holds Markeer als gelezen, Vastzetten, Dempen and
// Verwijderen. Rows sit in one panel, divided by a line that starts after the photo. While selecting, a tick comes
// before it, the … goes, and a click chooses it instead of opening it.
const props = defineProps<{
  thread: EmailThread;
  preview: string | null;
  isSelected: boolean;
  isPinned: boolean;
  isMuted: boolean;
  isLocked: boolean;
  canPin: boolean;
  isSelecting?: boolean;
  isChosen?: boolean;
}>();

const emit = defineEmits<{ open: []; action: [id: 'read' | 'pin' | 'mute' | 'delete'] }>();

const isUnread = computed(() => isThreadUnread(props.thread));
const latest = computed(() => latestMessage(props.thread));
const subject = computed(() => threadSubject(props.thread));
const items = computed<PaveMenuItem[]>(() => [
  ...(isUnread.value ? [{ id: 'read', label: EMAIL_MARK_READ, icon: 'IconEnvelopeOpenSolid' as const }] : []),
  ...(!props.isLocked && (props.isPinned || props.canPin)
    ? [{ id: 'pin', label: props.isPinned ? EMAIL_UNPIN : EMAIL_PIN, icon: 'IconBookmarkSolid' as const }]
    : []),
  props.isMuted ? { id: 'mute', label: EMAIL_UNMUTE, icon: 'IconBellSolid' } : { id: 'mute', label: EMAIL_MUTE, icon: 'IconBellSlashSolid' },
  { id: 'delete', label: EMAIL_DELETE, icon: 'IconTrash', isDanger: true, startsSection: true },
]);
</script>

<template>
  <div class="group relative">
    <button
      type="button"
      data-notification-row
      :aria-current="isSelected && !isSelecting ? 'true' : undefined"
      :aria-pressed="isSelecting ? isChosen : undefined"
      :aria-label="isSelecting ? SELECT_ROW(isLocked ? EMAIL_LOCKED_THREAD : participantNames(thread)) : undefined"
      :class="(isSelecting ? isChosen : isSelected) ? 'bg-tint' : 'hover:bg-surface'"
      class="flex w-full items-start gap-3 pl-5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
      @click="emit('open')"
    >
      <NotificationCheckMark v-if="isSelecting" :is-on="Boolean(isChosen)" class="mt-6" />
      <span class="relative mt-3 shrink-0">
        <span v-if="isUnread && !isSelecting" class="absolute -left-3.5 top-1/2 size-2.25 -translate-y-1/2 rounded-full bg-brand">
          <span class="sr-only">{{ NOTIFICATIONS_UNREAD }}</span>
        </span>
        <span v-if="isLocked" class="flex size-11 items-center justify-center rounded-full bg-tint text-brand">
          <PaveAssetIcon name="IconLockClosedSolid" class="size-4.5" />
        </span>
        <EmailAvatarStack v-else :people="participants(thread)" :size="44" />
      </span>
      <span class="min-w-0 flex-1 border-b border-card-line py-3 pr-4 group-last/li:border-b-0">
        <span class="flex items-baseline gap-1.5">
          <span translate="no" :class="isUnread ? 'font-semibold' : 'font-medium'" class="min-w-0 truncate text-[0.9375rem] text-heading">
            {{ isLocked ? EMAIL_LOCKED_THREAD : participantNames(thread) }}
          </span>
          <PaveAssetIcon v-if="isLocked" name="IconLockClosedSolid" class="size-2.75 shrink-0 text-subtle" />
          <PaveAssetIcon v-if="isMuted" name="IconBellSlashSolid" class="size-2.75 shrink-0 text-subtle" />
          <span class="flex-1" />
          <time
            v-if="latest"
            :datetime="latest.date"
            :class="[isUnread ? 'text-brand' : 'text-subtle', isSelecting ? '' : 'group-hover:invisible group-focus-within:invisible [@media(hover:none)]:invisible']"
            class="shrink-0 text-xs"
          >
            {{ notificationTime(latest.date) }}
          </time>
        </span>
        <template v-if="!isLocked">
          <span v-if="subject" translate="no" class="mt-0.5 block truncate text-[0.8125rem] text-heading">{{ subject }}</span>
          <span v-if="preview" translate="no" class="mt-0.5 line-clamp-2 text-[0.8125rem] leading-snug text-subtle">{{ preview }}</span>
          <span v-else-if="!subject" class="mt-0.5 block text-[0.8125rem] text-subtle">{{ EMAIL_NO_SUBJECT }}</span>
        </template>
      </span>
    </button>
    <PaveMenu
      v-if="!isSelecting"
      :items="items"
      :label="EMAIL_MORE"
      class="absolute right-2 top-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      @select="emit('action', $event as 'read' | 'pin' | 'mute' | 'delete')"
    >
      <span class="flex size-8 items-center justify-center rounded-full bg-white text-subtle shadow-sm hover:text-heading">
        <PaveAssetIcon name="IconEllipsis" class="size-4" />
      </span>
    </PaveMenu>
  </div>
</template>
