<script setup lang="ts">
import type { EmailAddress, EmailAttachment, EmailMessage } from '#shared/types/email';
import type { EmailAylaTask } from '~/utils/email/emailChat';
import type { PaveMenuItem } from '~/types/menu';

// One e-mail conversation, laid out like Messages, as on iOS (EmailThreadScreen): their bubbles grey on the left, yours
// in PAVE's colour on the right, photos as pictures, who joined, and the reply field at the bottom like Ayla's. The name
// at the top opens "Info": the person, what you shared and your other conversations. The … holds Ayla's help, Iemand
// toevoegen, Doorsturen, Dempen and Vergrendelen. A locked conversation first asks for your PIN.
const props = defineProps<{
  threadId: string;
}>();

const emit = defineEmits<{
  back: [];
  delete: [];
  openThread: [threadId: string];
}>();

/** iCloud allows about 20 MB per message, and base64 makes files a third bigger. */
const MAX_FILES_SIZE = 15 * 1024 * 1024;

const email = useEmail();
const marks = useEmailMarks();
const chatLock = useAylaChatLock();
const aylaHelp = useEmailAyla();
const vault = useVault();
const vaultAdd = useVaultAdd();

const text = ref('');
const files = ref<File[]>([]);
const isSending = ref(false);
const problem = ref<string | null>(null);
const loadProblem = ref<string | null>(null);
const isLoadingBodies = ref(false);
/** Who the next reply goes to after "Antwoord" or "Allen antwoorden" on one message; null is everyone, as in a group chat. */
const replyTarget = ref<{ message: EmailMessage; onlySender: boolean } | null>(null);
/** People added to the conversation, in Cc on the next reply. */
const addedPeople = ref<EmailAddress[]>([]);
/** The earlier messages go along under that reply, so the people added can read back. */
const sendsHistory = ref(true);
const summary = ref<string | null>(null);
const aylaWorking = ref<EmailAylaTask | null>(null);
const askingAyla = ref<EmailAylaTask | null>(null);
const deletingMessage = ref<EmailMessage | null>(null);
const formatted = ref<EmailMessage | null>(null);
const forwarding = ref<EmailMessage[] | null>(null);
const pinMode = ref<'enter' | 'create' | null>(null);
const pinError = ref<string | null>(null);
const isCheckingPin = ref(false);
const dialogs = reactive({ person: false, addPerson: false, vault: false, formatted: false, forward: false });

const ids = { text: useId() };
const scrollerRef = useTemplateRef<HTMLElement>('scroller');
const textareaRef = useTemplateRef<HTMLTextAreaElement>('textarea');
const fileInputRef = useTemplateRef<HTMLInputElement>('fileInput');
const photoInputRef = useTemplateRef<HTMLInputElement>('photoInput');
const deleteThreadRef = useTemplateRef<{ open: () => void }>('confirmDeleteThread');
const deleteMessageRef = useTemplateRef<{ open: () => void }>('confirmDeleteMessage');
const consentRef = useTemplateRef<{ open: () => void }>('confirmAyla');

let textBeforeDictation = '';
const dictation = useSpeechDictation((transcript) => {
  text.value = `${textBeforeDictation}${textBeforeDictation ? ' ' : ''}${transcript}`;
});

const thread = computed(() => email.threadById(props.threadId));
const me = computed(() => email.state.value.account?.address ?? '');
/** You, with your other addresses (a Gmail that forwards to iCloud): a reply never goes back to them. */
const myAddresses = computed(() => [...new Set([me.value, ...email.state.value.myAddresses, ...marks.state.value.otherAddresses])]);
const people = computed(() => (thread.value ? participants(thread.value) : []));
const names = computed(() => (thread.value ? participantNames(thread.value) : ''));
const subject = computed(() => (thread.value ? threadSubject(thread.value) : ''));
const isGroup = computed(() => people.value.length > 1);
const isMuted = computed(() => (thread.value ? marks.isMuted(thread.value) : false));
const isLocked = computed(() => (thread.value ? marks.isLocked(thread.value) : false));
const isHidden = computed(() => isLocked.value && !chatLock.state.value.isUnlocked);
const messages = computed(() => thread.value?.messages ?? []);
const layouts = computed(() => bubbleLayout(messages.value));
const joins = computed(() => joinLines(messages.value, myAddresses.value));
const lastSentId = computed(() => {
  const last = messages.value.at(-1);
  return last?.isFromMe ? last.id : null;
});
const bodies = computed(() => email.state.value.bodies);

/** The message a reply answers: the newest one from someone else, as on iOS. */
const original = computed(() => replyTarget.value?.message ?? [...messages.value].reverse().find((message) => !message.isFromMe) ?? messages.value.at(-1) ?? null);
const recipients = computed(() => {
  const message = original.value;
  if (!message) return { to: [] as EmailAddress[], cc: [] as EmailAddress[] };
  let base = replyRecipients(message, myAddresses.value, !replyTarget.value?.onlySender);
  // Someone you added has not answered yet, so they are only on your own last message: keep them on the reply.
  const mine = [...messages.value].reverse().find((entry) => entry.isFromMe);
  if (!replyTarget.value && mine && mine.date > message.date) base = withPeople(base, [...mine.to, ...mine.cc]);
  return withPeople(base, addedPeople.value);
});
const recipientsLabel = computed(() => [...recipients.value.to, ...recipients.value.cc].map(displayName).join(', '));
/** Everyone who wrote in this conversation, for "Alleen aan …". */
const senders = computed(() => {
  const seen = new Set<string>();
  return [...messages.value].reverse().filter((message) => {
    const key = message.from.address.toLowerCase();
    if (message.isFromMe || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
});
const canSend = computed(() => Boolean((text.value.trim() || files.value.length) && recipients.value.to.length && !isSending.value));

/** Someone added goes in Cc, as in Mail; nobody twice, and never yourself. */
function withPeople(base: { to: EmailAddress[]; cc: EmailAddress[] }, extra: EmailAddress[]) {
  const seen = new Set([...base.to, ...base.cc].map((person) => person.address.toLowerCase()).concat(myAddresses.value.map((address) => address.toLowerCase())));
  return { to: base.to, cc: [...base.cc, ...extra.filter((person) => !seen.has(person.address.toLowerCase()) && seen.add(person.address.toLowerCase()))] };
}

const moreItems = computed<PaveMenuItem[]>(() => [
  { id: 'summarize', label: EMAIL_MENU_SUMMARIZE, icon: 'IconAyla', isDisabled: aylaWorking.value !== null },
  { id: 'suggest', label: EMAIL_MENU_SUGGEST, icon: 'IconAyla', isDisabled: aylaWorking.value !== null },
  { id: 'add', label: EMAIL_ADD_PERSON, icon: 'IconUserPlusSolid', startsSection: true },
  { id: 'forward', label: messages.value.length === 1 ? EMAIL_FORWARD : EMAIL_FORWARD_THREAD, icon: 'IconArrowUturnRightSolid' },
  isMuted.value ? { id: 'unmute', label: EMAIL_UNMUTE, icon: 'IconBellSolid' } : { id: 'mute', label: EMAIL_MUTE, icon: 'IconBellSlashSolid' },
  isLocked.value
    ? { id: 'unlock', label: EMAIL_UNLOCK, icon: 'IconLockOpenSolid' }
    : { id: 'lock', label: EMAIL_LOCK, icon: 'IconLockClosedSolid', isDisabled: !chatLock.isAvailable.value },
  { id: 'delete', label: EMAIL_DELETE_THREAD, icon: 'IconTrash', isDanger: true, startsSection: true },
]);
const attachItems: PaveMenuItem[] = [
  { id: 'photos', label: EMAIL_ATTACH_PHOTOS, icon: 'IconPhotoSolid' },
  { id: 'file', label: EMAIL_ATTACH_FILE, icon: 'IconPaperclip' },
  { id: 'vault', label: EMAIL_ATTACH_VAULT, icon: 'IconFolder' },
];
const aylaItems: PaveMenuItem[] = [
  { id: 'suggest', label: EMAIL_AYLA_SUGGEST, icon: 'IconAyla' },
  { id: 'summarize', label: EMAIL_AYLA_SUMMARIZE, icon: 'IconListBulletSolid' },
];

function scrollToEnd() {
  nextTick(() => {
    const scroller = scrollerRef.value;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  });
}

async function open() {
  const current = thread.value;
  if (!current || isHidden.value) return;
  loadProblem.value = null;
  isLoadingBodies.value = true;
  email.markRead(current.id);
  const { error } = await email.loadBodies(current);
  isLoadingBodies.value = false;
  loadProblem.value = error;
  scrollToEnd();
}

function focusField() {
  nextTick(() => textareaRef.value?.focus());
}

function chooseMore(id: string) {
  const current = thread.value;
  if (!current) return;
  if (id === 'summarize') askAyla('summarize');
  else if (id === 'suggest') askAyla('suggestReply');
  else if (id === 'add') dialogs.addPerson = true;
  else if (id === 'forward') startForward(current.messages);
  else if (id === 'mute' || id === 'unmute') marks.toggleMute(current);
  else if (id === 'lock') startLocking();
  else if (id === 'unlock') marks.setLocked(current, false);
  else if (id === 'delete') deleteThreadRef.value?.open();
}

function chooseAttach(id: string) {
  if (id === 'photos') photoInputRef.value?.click();
  else if (id === 'file') fileInputRef.value?.click();
  else dialogs.vault = true;
}

function addFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  files.value = [...files.value, ...Array.from(input.files ?? [])];
  input.value = '';
}

function removeFile(index: number) {
  files.value = files.value.filter((_, position) => position !== index);
}

function reply(message: EmailMessage, onlySender: boolean) {
  replyTarget.value = { message, onlySender };
  focusField();
}

function startForward(list: EmailMessage[]) {
  forwarding.value = list;
  dialogs.forward = true;
}

function addPerson(person: EmailAddress) {
  addedPeople.value = [...addedPeople.value, person];
  focusField();
}

async function send() {
  const message = original.value;
  const current = thread.value;
  if (!canSend.value || !message || !current) return;
  if (files.value.reduce((sum, file) => sum + file.size, 0) > MAX_FILES_SIZE) {
    problem.value = EMAIL_TOO_LARGE;
    return;
  }
  if (dictation.isListening.value) dictation.stop();
  isSending.value = true;
  problem.value = null;
  const history = addedPeople.value.length && sendsHistory.value ? quotedHistory(current.messages, bodies.value) : '';
  // The field empties at once and the bubble shows (useEmail.send), as in Messages; a failure gives it all back.
  const draft = { text: text.value, files: files.value, addedPeople: addedPeople.value, replyTarget: replyTarget.value };
  const sending = email.send({
    to: recipients.value.to,
    cc: recipients.value.cc,
    subject: replySubject(message.subject),
    text: text.value + history,
    shownText: text.value,
    files: files.value,
    replyTo: message,
  });
  text.value = '';
  files.value = [];
  addedPeople.value = [];
  replyTarget.value = null;
  const result = await sending;
  isSending.value = false;
  if (result.error !== null) {
    problem.value = result.error || EMAIL_REPLY_FAILED;
    text.value = draft.text;
    files.value = draft.files;
    addedPeople.value = draft.addedPeople;
    replyTarget.value = draft.replyTarget;
    return;
  }
  await open();
}

/** Enter with Ctrl or ⌘ sends, as in Mail; Enter alone makes a new line. */
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    send();
  }
}

function toggleDictation() {
  if (dictation.isListening.value) {
    dictation.stop();
    return;
  }
  textBeforeDictation = text.value.trim();
  dictation.start();
}

function cancelDictation() {
  dictation.stop();
  text.value = textBeforeDictation;
}

function finishDictation() {
  dictation.stop();
  focusField();
}

// Ayla: asked once, then the ✨ goes straight to her.
function askAyla(task: EmailAylaTask) {
  if (aylaHelp.isAllowed.value) runAyla(task);
  else {
    askingAyla.value = task;
    consentRef.value?.open();
  }
}

function allowAyla() {
  aylaHelp.allow();
  if (askingAyla.value) runAyla(askingAyla.value);
  askingAyla.value = null;
}

/** A reply lands in the reply field, to change and send yourself; a summary as a card above it. */
async function runAyla(task: EmailAylaTask) {
  const current = thread.value;
  if (!current || aylaWorking.value) return;
  aylaWorking.value = task;
  problem.value = null;
  const { text: answer, error } = await aylaHelp.run(task, current, text.value);
  aylaWorking.value = null;
  if (error || !answer) {
    problem.value = error ?? EMAIL_AYLA_FAILED;
    return;
  }
  if (task === 'summarize') summary.value = answer;
  else {
    text.value = answer;
    focusField();
  }
}

/** "Bewaar in kluis": adding evidence opens with this file in it; you check it and save. */
async function saveToVault(message: EmailMessage, attachment: EmailAttachment) {
  try {
    const blob = await (await fetch(email.attachmentUrl(message, attachment.index))).blob();
    vaultAdd.open({ documents: [new File([blob], attachment.name, { type: attachment.mimeType || blob.type })] });
  } catch {
    problem.value = EMAIL_ERRORS.network;
  }
}

async function deleteMessage() {
  const message = deletingMessage.value;
  deletingMessage.value = null;
  if (!message) return;
  const { error } = await email.deleteMessage(message);
  problem.value = error;
}

// Locking, as on iOS: with a PIN already it locks at once and the conversation closes; otherwise you choose one first.
async function startLocking() {
  if (chatLock.state.value.status !== 'ready') await chatLock.load();
  if (!chatLock.isAvailable.value) return;
  if (chatLock.state.value.hasPin) lock();
  else {
    pinError.value = null;
    pinMode.value = 'create';
  }
}

function lock() {
  const current = thread.value;
  if (!current) return;
  marks.setLocked(current, true);
  emit('back');
}

async function completePin(pin: string) {
  pinError.value = null;
  isCheckingPin.value = true;
  if (pinMode.value === 'create') {
    const { isFailed } = await chatLock.createPin(pin);
    isCheckingPin.value = false;
    if (isFailed) {
      pinError.value = AYLA_PINCODE_FAILED;
      return;
    }
    pinMode.value = null;
    lock();
    return;
  }
  const result = await chatLock.checkPin(pin);
  isCheckingPin.value = false;
  if (result === 'right') {
    pinMode.value = null;
    open();
  } else pinError.value = { wrong: AYLA_PIN_WRONG, blocked: AYLA_PIN_BLOCKED, failed: AYLA_PINCODE_FAILED }[result];
}

watch(
  () => props.threadId,
  () => {
    text.value = '';
    files.value = [];
    problem.value = null;
    summary.value = null;
    replyTarget.value = null;
    addedPeople.value = [];
    sendsHistory.value = true;
    open();
  },
  { immediate: true },
);

// New mail in this conversation (a refresh) is read at once while it is open.
watch(
  () => thread.value?.messages.length,
  (count, previous) => {
    if (previous !== undefined && count !== previous) open();
  },
);

onMounted(() => {
  marks.load();
  aylaHelp.loadConsent();
  if (chatLock.state.value.status === 'idle') chatLock.load();
});

const iconButton =
  'flex size-9 items-center justify-center rounded-full text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand';
const pill = 'flex min-h-7.5 items-center gap-1 rounded-full border border-card-line bg-white px-2.5 text-xs text-heading';
</script>

<template>
  <LayoutEmptyState
    v-if="!thread"
    icon="IconEnvelopeSolid"
    :title="EMAIL_THREAD_NOT_FOUND_TITLE"
    :message="EMAIL_THREAD_NOT_FOUND_MESSAGE"
    class="h-full justify-center"
  />
  <section v-else class="flex h-full min-h-0 flex-col" :aria-label="isHidden ? EMAIL_LOCKED_THREAD : names">
    <header class="flex shrink-0 items-center gap-2 border-b border-card-line px-3 py-2 sm:px-5">
      <button type="button" :aria-label="EMAIL_BACK" :class="iconButton" class="lg:hidden" @click="emit('back')">
        <PaveAssetIcon name="IconChevronRightSolid" class="size-4 rotate-180" />
      </button>
      <!-- Their photo with the name under it, as in Messages; it opens Info. -->
      <button
        type="button"
        :disabled="isHidden || !people.length"
        :aria-label="isHidden ? EMAIL_LOCKED_THREAD : EMAIL_PERSON_OPEN(names)"
        class="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:hover:bg-transparent"
        @click="dialogs.person = true"
      >
        <EmailAvatarStack v-if="!isHidden && people.length" :people="people" :size="30" />
        <span v-else class="flex size-7.5 items-center justify-center rounded-full bg-tint text-brand">
          <PaveAssetIcon name="IconLockClosedSolid" class="size-3.5" />
        </span>
        <span class="flex max-w-full items-center gap-1">
          <span translate="no" class="truncate text-xs font-medium text-heading">{{ isHidden ? EMAIL_LOCKED_THREAD : names }}</span>
          <PaveAssetIcon v-if="!isHidden" name="IconChevronRightSolid" class="size-2 shrink-0 text-subtle" />
        </span>
      </button>
      <PaveMenu v-if="!isHidden" :items="moreItems" :label="EMAIL_MORE" @select="chooseMore">
        <span :class="iconButton"><PaveAssetIcon name="IconEllipsis" class="size-4.5" /></span>
      </PaveMenu>
      <span v-else class="size-9" aria-hidden="true" />
    </header>

    <!-- Locked: nothing of the conversation shows until the PIN (iOS EmailLockGate). -->
    <div v-if="isHidden" class="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <LayoutEmptyState icon="IconLockClosedSolid" :title="EMAIL_LOCKED_THREAD" :message="EMAIL_PIN_ENTER" />
      <button
        type="button"
        class="h-11 rounded-xl bg-brand px-5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        @click="(pinError = null), (pinMode = 'enter')"
      >
        {{ EMAIL_UNLOCK }}
      </button>
    </div>

    <template v-else>
      <div ref="scroller" class="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 pt-2 sm:px-5" :aria-busy="isLoadingBodies">
        <p v-if="subject" translate="no" class="px-8 pt-2 text-center text-xs text-subtle">{{ subject }}</p>
        <p v-if="isMuted" class="flex items-center justify-center gap-1 pt-1 text-xs text-subtle">
          <PaveAssetIcon name="IconBellSlashSolid" class="size-3" />
          {{ EMAIL_MUTED }}
        </p>
        <p v-if="loadProblem" role="alert" class="mt-2 rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ loadProblem }}</p>
        <EmailMessageRow
          v-for="(message, index) in messages"
          :key="message.id"
          :message="message"
          :body="bodies[message.id] ?? null"
          :layout="layouts[index]!"
          :attachment-url="(attachmentIndex) => email.attachmentUrl(message, attachmentIndex)"
          :is-group="isGroup"
          :shows-sent="message.id === lastSentId"
          :join-lines="joins[message.id] ?? []"
          :has-others="replyRecipients(message, me, true).to.length + replyRecipients(message, me, true).cc.length > 1"
          :can-save-to-vault="vault.state.value.status !== 'failed'"
          @reply="reply(message, true)"
          @reply-all="reply(message, false)"
          @forward="startForward([message])"
          @delete="(deletingMessage = message), deleteMessageRef?.open()"
          @show-formatted="(formatted = message), (dialogs.formatted = true)"
          @save-to-vault="saveToVault(message, $event)"
        />
      </div>

      <!-- The reply field floats where Ayla's composer is in her chat, with the same plus, Ayla mark, microphone and send. -->
      <form class="flex shrink-0 flex-col gap-1.5 px-3 pb-3 pt-1 sm:px-5" @submit.prevent="send">
        <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>

        <div v-if="summary" class="rounded-2xl border border-card-line bg-white px-3 pb-2.5 pt-1">
          <div class="flex items-center gap-1.5">
            <AylaSlashIcon :blocks="4" class="h-3.5 w-2.25" />
            <span class="flex-1 text-xs text-subtle">{{ EMAIL_AYLA_SUMMARY_TITLE }}</span>
            <button type="button" :aria-label="EMAIL_AYLA_SUMMARY_CLOSE" :class="iconButton" class="size-8" @click="summary = null">
              <PaveAssetIcon name="IconXMark" class="size-2.5 text-subtle" />
            </button>
          </div>
          <p class="max-h-44 select-text overflow-y-auto whitespace-pre-wrap text-sm text-heading">{{ summary }}</p>
          <p class="mt-1 text-xs text-subtle">{{ EMAIL_AYLA_MISTAKES }}</p>
        </div>

        <!-- The people you added, each with a ✕, and whether the earlier messages go along. -->
        <div v-if="addedPeople.length" class="flex flex-wrap items-center gap-1.5 pl-3">
          <span v-for="person in addedPeople" :key="person.address" :class="pill" class="pr-0.5">
            <span translate="no" class="max-w-48 truncate">{{ EMAIL_ADDED_PERSON(displayName(person)) }}</span>
            <button
              type="button"
              :aria-label="EMAIL_NOT_ADDING(displayName(person))"
              class="flex size-6 items-center justify-center rounded-full text-subtle hover:bg-surface"
              @click="addedPeople = addedPeople.filter((entry) => entry.address !== person.address)"
            >
              <PaveAssetIcon name="IconXMark" class="size-2" />
            </button>
          </span>
          <button
            type="button"
            :aria-pressed="sendsHistory"
            :title="EMAIL_SEND_HISTORY_HINT"
            :class="sendsHistory ? 'bg-tint text-brand' : 'text-subtle'"
            class="flex min-h-7.5 items-center gap-1 rounded-full border border-card-line px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-brand"
            @click="sendsHistory = !sendsHistory"
          >
            <PaveAssetIcon :name="sendsHistory ? 'IconCheck' : 'IconXMark'" class="size-2.5" />
            {{ EMAIL_SEND_HISTORY }}
          </button>
        </div>

        <!-- Only after Antwoord or Allen antwoorden on one message: who the reply goes to, and a way back. -->
        <div v-if="replyTarget" class="flex items-center gap-1 pl-3">
          <PaveMenu
            :items="[
              { id: 'everyone', label: EMAIL_REPLY_ALL, icon: 'IconUserGroupSolid' },
              ...senders.map((message) => ({ id: message.id, label: EMAIL_REPLY_ONLY(displayName(message.from)), icon: 'IconUserSolid' as const })),
            ]"
            :label="EMAIL_CHANGE_RECIPIENTS(recipientsLabel)"
            opens-up
            aligns-left
            @select="(id) => (replyTarget = id === 'everyone' ? null : { message: senders.find((message) => message.id === id)!, onlySender: true })"
          >
            <span :class="pill">
              <span translate="no" class="max-w-64 truncate">{{ replyTarget.onlySender ? EMAIL_TO(recipientsLabel) : EMAIL_TO_EVERYONE }}</span>
              <PaveAssetIcon name="IconChevronDown" class="size-2 text-subtle" />
            </span>
          </PaveMenu>
          <button type="button" :aria-label="EMAIL_BACK_TO_EVERYONE" :class="iconButton" class="size-8" @click="replyTarget = null">
            <PaveAssetIcon name="IconXMark" class="size-2.5 text-subtle" />
          </button>
        </div>

        <ul v-if="files.length" class="flex flex-wrap gap-1.5 pl-3">
          <li v-for="(file, index) in files" :key="`${file.name}-${index}`">
            <AylaAttachmentChip :name="file.name" is-removable @remove="removeFile(index)" />
          </li>
        </ul>

        <AylaDictationBar v-if="dictation.isListening.value" :text="text" @cancel="cancelDictation" @done="finishDictation" />
        <div v-else class="flex min-h-13.25 items-center gap-2 rounded-composer bg-white py-2 pl-3 pr-2.75 shadow-composer">
          <input ref="fileInput" type="file" multiple class="sr-only" tabindex="-1" @change="addFiles" />
          <input ref="photoInput" type="file" accept="image/*" multiple class="sr-only" tabindex="-1" @change="addFiles" />
          <PaveMenu :items="attachItems" :label="EMAIL_ADD_ATTACHMENT" opens-up aligns-left @select="chooseAttach">
            <span class="flex size-7 items-center justify-center rounded-full hover:bg-surface">
              <PaveAssetIcon name="IconPlus" class="size-4 text-brand" />
            </span>
          </PaveMenu>
          <label :for="ids.text" class="sr-only">{{ EMAIL_REPLY_TO(recipientsLabel) }}</label>
          <textarea
            :id="ids.text"
            ref="textarea"
            v-model="text"
            rows="1"
            :placeholder="aylaWorking === 'suggestReply' ? EMAIL_AYLA_WRITING : EMAIL_MESSAGE_PLACEHOLDER"
            class="h-7 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-sm font-medium text-heading placeholder:text-subtle focus:outline-none"
            @keydown="handleKeydown"
          />
          <!-- Ayla: with text typed she makes it a proper reply; without, a reply or a summary. -->
          <span v-if="aylaWorking" role="status" :aria-label="EMAIL_AYLA_BUSY" class="flex size-8 items-center justify-center">
            <AylaSlashIcon :blocks="4" class="h-4.25 w-2.75 animate-pulse" />
          </span>
          <button
            v-else-if="text.trim()"
            type="button"
            :aria-label="EMAIL_AYLA_IMPROVE"
            :title="EMAIL_AYLA_IMPROVE"
            class="flex size-8 items-center justify-center rounded-full hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
            @click="askAyla('improve')"
          >
            <AylaSlashIcon :blocks="4" class="h-4.25 w-2.75" />
          </button>
          <PaveMenu v-else :items="aylaItems" :label="EMAIL_ASK_AYLA" opens-up @select="askAyla($event === 'suggest' ? 'suggestReply' : 'summarize')">
            <span class="flex size-8 items-center justify-center rounded-full hover:bg-surface">
              <AylaSlashIcon :blocks="4" class="h-4.25 w-2.75" />
            </span>
          </PaveMenu>
          <AylaComposerButtons
            :can-send="canSend"
            :is-writing="false"
            :is-dictation-supported="dictation.isSupported.value"
            :is-listening="dictation.isListening.value"
            @send="send"
            @toggle-dictation="toggleDictation"
          />
        </div>
      </form>
    </template>
  </section>

  <LayoutConfirmSheet ref="confirmDeleteThread" :title="EMAIL_DELETE_TITLE" :message="EMAIL_DELETE_MESSAGE" :confirm-label="EMAIL_DELETE" @confirm="emit('delete')" />
  <LayoutConfirmSheet ref="confirmDeleteMessage" :title="EMAIL_DELETE_ONE_TITLE" :message="EMAIL_DELETE_MESSAGE" :confirm-label="EMAIL_DELETE" @confirm="deleteMessage" />
  <LayoutConfirmSheet ref="confirmAyla" :title="EMAIL_AYLA_CONSENT_TITLE" :message="EMAIL_AYLA_CONSENT_MESSAGE" :confirm-label="EMAIL_ASK_AYLA" @confirm="allowAyla" />
  <EmailPersonDialog
    v-model:open="dialogs.person"
    :person="people[0] ?? null"
    :group-thread-id="isGroup ? threadId : null"
    @open-thread="emit('openThread', $event)"
  />
  <EmailAddPersonDialog
    v-model:open="dialogs.addPerson"
    :excluded="[...people, ...addedPeople].map((person) => person.address).concat(me)"
    @add="addPerson"
  />
  <EmailVaultPickerDialog v-model:open="dialogs.vault" @add="files = [...files, ...$event]" />
  <EmailFormattedDialog v-model:open="dialogs.formatted" :title="formatted?.subject || EMAIL_SHOW_FORMATTED" :html="formatted ? bodies[formatted.id]?.html ?? null : null" />
  <EmailComposeDialog v-model:open="dialogs.forward" :forwarding="forwarding" @sent="(id) => id && emit('openThread', id)" />
  <AylaPinDialog
    v-if="pinMode"
    :mode="pinMode"
    :error="pinError"
    :is-busy="isCheckingPin"
    @complete="completePin"
    @forgot="pinMode = null"
    @close="pinMode = null"
  />
</template>
