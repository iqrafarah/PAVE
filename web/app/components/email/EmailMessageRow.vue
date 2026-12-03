<script setup lang="ts">
import type { EmailAttachment, EmailMessage, EmailMessageBody } from '#shared/types/email';
import type { EmailBubbleLayout } from '~/utils/email/emailChat';
import type { PaveMenuItem } from '~/types/menu';

// One message in the conversation, as in Messages (iOS EmailMessageRow): the time above where a pause starts, who joined,
// in a group their name above their first bubble and their photo beside their last; photos as pictures, files as
// cards, the text last with the tail. Holding a message on iOS is the … beside it here: Antwoord, Allen antwoorden,
// Doorsturen, Kopiëren, Bekijk opgemaakt and Verwijderen. A file has its own: Openen, Bewaar in kluis.
const props = defineProps<{
  message: EmailMessage;
  body: EmailMessageBody | null;
  layout: EmailBubbleLayout;
  attachmentUrl: (index: number) => string;
  isGroup: boolean;
  showsSent: boolean;
  joinLines: string[];
  hasOthers: boolean;
  canSaveToVault: boolean;
}>();

const emit = defineEmits<{
  reply: [];
  replyAll: [];
  forward: [];
  delete: [];
  showFormatted: [];
  saveToVault: [attachment: EmailAttachment];
}>();

const mine = computed(() => props.message.isFromMe);
const photos = computed(() => props.body?.attachments.filter(isPhoto) ?? []);
const files = computed(() => props.body?.attachments.filter((file) => !isPhoto(file)) ?? []);
const parts = computed(() => splitForward(props.body?.text ?? ''));
const showsName = computed(() => props.isGroup && !mine.value && (props.layout.isFirstOfRun || props.joinLines.length > 0));

const menuItems = computed<PaveMenuItem[]>(() => [
  { id: 'reply', label: EMAIL_REPLY, icon: 'IconArrowUturnLeftSolid' },
  ...(props.hasOthers ? [{ id: 'replyAll', label: EMAIL_REPLY_ALL_ACTION, icon: 'IconArrowUturnLeftSolid' as const }] : []),
  { id: 'forward', label: EMAIL_FORWARD, icon: 'IconArrowUturnRightSolid' },
  ...(props.body?.text ? [{ id: 'copy', label: EMAIL_COPY, icon: 'IconDocumentDuplicate' as const }] : []),
  ...(props.body?.html ? [{ id: 'formatted', label: EMAIL_SHOW_FORMATTED, icon: 'IconDocumentText' as const }] : []),
  { id: 'delete', label: EMAIL_DELETE, icon: 'IconTrash', isDanger: true, startsSection: true },
]);

function fileItems(): PaveMenuItem[] {
  return [
    { id: 'open', label: EMAIL_OPEN, icon: 'IconEyeSolid' },
    ...(props.canSaveToVault ? [{ id: 'vault', label: EMAIL_SAVE_TO_VAULT, icon: 'IconFolderArrowDownSolid' as const }] : []),
    { id: 'forward', label: EMAIL_FORWARD, icon: 'IconArrowUturnRightSolid' },
    { id: 'delete', label: EMAIL_DELETE, icon: 'IconTrash', isDanger: true, startsSection: true },
  ];
}

function choose(id: string) {
  if (id === 'reply') emit('reply');
  else if (id === 'replyAll') emit('replyAll');
  else if (id === 'forward') emit('forward');
  else if (id === 'formatted') emit('showFormatted');
  else if (id === 'delete') emit('delete');
  else if (id === 'copy') navigator.clipboard?.writeText(props.body?.text ?? '').catch(() => {});
}

/** Where a file is: your own copy in this browser while it is still being sent, otherwise the mailbox. */
function urlOf(file: EmailAttachment) {
  return file.localUrl ?? props.attachmentUrl(file.index);
}

function chooseForFile(id: string, file: EmailAttachment) {
  if (id === 'open') window.open(urlOf(file), '_blank', 'noopener');
  else if (id === 'vault') emit('saveToVault', file);
  else choose(id);
}

// The tail on the last bubble of a run, as in Messages.
const bubbleShape = computed(() => {
  if (!props.layout.isLastOfRun) return 'rounded-2xl';
  return mine.value ? 'rounded-2xl rounded-br-md' : 'rounded-2xl rounded-bl-md';
});
</script>

<template>
  <div :class="[mine ? 'items-end' : 'items-start', layout.isFirstOfRun ? 'mt-2' : 'mt-0.5']" class="group/message flex flex-col">
    <time v-if="layout.showsTime" :datetime="message.date" class="w-full pb-1.5 pt-3.5 text-center text-xs text-subtle">
      {{ messageTime(message.date) }}
    </time>
    <p v-for="line in joinLines" :key="line" translate="no" class="w-full px-8 py-2 text-center text-xs text-subtle">{{ line }}</p>
    <span v-if="showsName" translate="no" class="pb-0.5 pl-12 text-xs text-subtle">{{ displayName(message.from) }}</span>

    <!-- The whole width, so a bubble can grow to three quarters of it before its text wraps, as in Messages. -->
    <div :class="mine ? 'flex-row-reverse' : ''" class="flex w-full items-end gap-2">
      <template v-if="isGroup && !mine">
        <EmailAvatar v-if="layout.isLastOfRun" :person="message.from" :size="28" />
        <span v-else class="size-7 shrink-0" aria-hidden="true" />
      </template>

      <div :class="mine ? 'items-end' : 'items-start'" class="flex min-w-0 max-w-[min(34rem,75%)] flex-col gap-1">
        <!-- Photos sent together as one block, as in Messages. -->
        <div v-if="photos.length" :class="photos.length > 1 ? 'grid grid-cols-2' : ''" class="gap-0.5 overflow-hidden rounded-2xl">
          <div v-for="photo in photos" :key="photo.index" class="group/file relative">
            <a :href="urlOf(photo)" target="_blank" rel="noopener" class="block focus-visible:outline-2 focus-visible:outline-brand">
              <img :src="urlOf(photo)" :alt="EMAIL_PHOTO(photo.name)" loading="lazy" class="max-h-72 w-full min-w-24 bg-surface object-cover" />
            </a>
            <PaveMenu
              :items="fileItems()"
              :label="EMAIL_MESSAGE_ACTIONS"
              class="absolute right-1.5 top-1.5 opacity-0 group-hover/file:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
              @select="chooseForFile($event, photo)"
            >
              <span class="flex size-7 items-center justify-center rounded-full bg-white/90 text-heading shadow-sm">
                <PaveAssetIcon name="IconEllipsis" class="size-3.5" />
              </span>
            </PaveMenu>
          </div>
        </div>

        <div v-for="file in files" :key="file.index" class="group/file flex items-center gap-1">
          <a
            :href="urlOf(file)"
            :download="file.name"
            :aria-label="EMAIL_ATTACHMENT_OPEN(file.name)"
            :class="mine ? 'bg-brand text-white' : 'bg-surface text-heading'"
            class="flex max-w-72 items-center gap-2.5 rounded-2xl px-3 py-2.5 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <PaveAssetIcon name="IconDocumentTextSolid" :class="mine ? 'text-white' : 'text-brand'" class="size-5 shrink-0" />
            <span class="flex min-w-0 flex-col">
              <span translate="no" class="truncate text-sm font-medium">{{ file.name }}</span>
              <span :class="mine ? 'text-white/75' : 'text-subtle'" class="text-xs">{{ fileSize(file.size) }}</span>
            </span>
          </a>
          <PaveMenu
            :items="fileItems()"
            :label="EMAIL_MESSAGE_ACTIONS"
            class="opacity-0 group-hover/file:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
            @select="chooseForFile($event, file)"
          >
            <span class="flex size-7 items-center justify-center rounded-full text-subtle hover:bg-surface hover:text-heading">
              <PaveAssetIcon name="IconEllipsis" class="size-3.5" />
            </span>
          </PaveMenu>
        </div>

        <div v-if="!body || body.text.trim() || (!photos.length && !files.length)" :class="mine ? 'flex-row-reverse' : ''" class="flex max-w-full items-center gap-1">
          <div
            :class="[bubbleShape, mine ? 'bg-brand text-white' : 'bg-surface text-heading']"
            class="min-w-0 max-w-full px-3.5 py-2 text-[0.9375rem] leading-snug break-words"
          >
            <p v-if="!body" role="status" class="flex gap-1.5 py-1.5" :aria-label="EMAIL_MESSAGE_LOADING">
              <span class="h-2 w-28 animate-pulse rounded-full bg-current opacity-20" />
              <span class="h-2 w-16 animate-pulse rounded-full bg-current opacity-20" />
            </p>
            <template v-else>
              <p v-if="parts.note" translate="no" class="whitespace-pre-wrap break-words">{{ parts.note }}</p>
              <!-- A forwarded message under its own line, as iOS EmailForwardCard. -->
              <div v-if="parts.forwarded" :class="parts.note ? 'mt-2' : ''" class="border-l-2 border-current/30 pl-2.5">
                <p class="flex items-center gap-1 text-xs font-semibold opacity-80">
                  <PaveAssetIcon name="IconArrowUturnRightSolid" class="size-3" />
                  {{ EMAIL_FORWARDED }}
                </p>
                <p translate="no" class="mt-1 whitespace-pre-wrap break-words text-sm opacity-90">{{ parts.forwarded }}</p>
              </div>
              <button
                v-if="body.html"
                type="button"
                :class="mine ? 'text-white/85' : 'text-brand'"
                class="mt-1.5 flex items-center gap-1 text-xs font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                @click="emit('showFormatted')"
              >
                <PaveAssetIcon name="IconDocumentText" class="size-3.5" />
                {{ EMAIL_SHOW_FORMATTED }}
              </button>
            </template>
          </div>
          <PaveMenu
            :items="menuItems"
            :label="EMAIL_MESSAGE_ACTIONS"
            :aligns-left="!mine"
            class="shrink-0 opacity-0 group-hover/message:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
            @select="choose"
          >
            <span class="flex size-7 items-center justify-center rounded-full text-subtle hover:bg-surface hover:text-heading">
              <PaveAssetIcon name="IconEllipsis" class="size-3.5" />
            </span>
          </PaveMenu>
        </div>
      </div>
    </div>
    <span v-if="showsSent" class="pr-1 pt-0.5 text-xs text-subtle">{{ EMAIL_SENT_LABEL }}</span>
  </div>
</template>
