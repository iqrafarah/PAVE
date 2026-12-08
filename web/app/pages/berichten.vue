<script setup lang="ts">
import type { EmailThread } from '#shared/types/email';
import type { PaveMenuItem } from '~/types/menu';

// Berichten: your e-mail conversations with people, as on iOS (MessagesScreen). Its own place in the menu, so mail is
// never mistaken for a chat with Ayla, and Meldingen keeps only what PAVE tells you. As on Meldingen: the list on the
// left and the opened conversation as a chat on the right (on a small screen one at a time). Which one is open is in
// the address (?gesprek=), so the back button and a link from Ayla work. Pinned conversations sit on top as big photos;
// each row has its own menu to read, pin, mute or delete; deleted ones wait a week in "Recent verwijderd".
useHead({ title: `${MESSAGES_TITLE} - PAVE` });
definePageMeta({ showsChats: true });
useScreenChat();

const UNDO_MS = 5000;
const QUERY_KEY = 'gesprek';

const route = useRoute();
const router = useRouter();
const email = useEmail();
const marks = useEmailMarks();
const chatLock = useAylaChatLock();
const searchText = ref('');
const isAccountOpen = ref(false);
const isComposeOpen = ref(false);
const isTrashOpen = ref(false);
const searchId = useId();
// The conversations just deleted, while "Ongedaan maken" is on screen; they go to the bin of the mailbox after that.
const undoThreadIds = ref<string[]>([]);
// "Selecteren" in the …: ticks before the conversations, and a bar under the list that deletes the chosen ones in one
// go. Pinned ones are not part of it: unpin one to delete it with others (iOS).
const isSelecting = ref(false);
const chosenIds = ref<string[]>([]);
const problem = ref<string | null>(null);
let undoTimer: ReturnType<typeof setTimeout> | undefined;

const status = computed(() => email.state.value.status);
const isFiltered = computed(() => Boolean(searchText.value.trim()));
const isUnlocked = computed(() => chatLock.state.value.isUnlocked);
/** A locked conversation shows nothing of itself until the PIN, also not to the search. */
const isHidden = (thread: EmailThread) => marks.isLocked(thread) && !isUnlocked.value;
const pinned = computed(() => (isFiltered.value ? [] : email.threads.value.filter((thread) => marks.isPinned(thread) && !marks.isLocked(thread))));
const rows = computed(() =>
  email.threads.value
    .filter((thread) => !pinned.value.includes(thread))
    .filter((thread) => !isFiltered.value || (!isHidden(thread) && matches(thread, searchText.value)))
    .sort((a, b) => (latestMessage(b)?.date ?? '').localeCompare(latestMessage(a)?.date ?? '')),
);
const isEmpty = computed(() => !rows.value.length && !pinned.value.length);
/** As in Meldingen: Vandaag, Deze week and Eerder, each a small title above its own white panel. */
const sections = computed(() => {
  const now = new Date();
  const groups = new Map<string, EmailThread[]>();
  for (const thread of rows.value) {
    const title = sectionTitle(latestMessage(thread)?.date ?? '', now);
    groups.set(title, [...(groups.get(title) ?? []), thread]);
  }
  return Array.from(groups, ([title, threads]) => ({ title, threads }));
});
const selectedThreadId = computed(() => (typeof route.query[QUERY_KEY] === 'string' ? route.query[QUERY_KEY] : null));
const selected = computed(() => (selectedThreadId.value ? email.threadById(selectedThreadId.value) ?? null : null));
/** For Ayla's chat under the list: the page, and the conversation that is open. */
const seeing = computed(() => (selected.value ? `${MESSAGES_TITLE}, open: ${participantNames(selected.value)}` : MESSAGES_TITLE));

/** The people (names and addresses), the subject and the text of what was opened, as the search on iOS. */
function matches(thread: EmailThread, text: string) {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  const people = thread.messages.flatMap((message) => [message.from, ...message.to, ...message.cc]);
  const texts = thread.messages.map((message) => email.state.value.bodies[message.id]?.text ?? '');
  return [threadSubject(thread), ...people.flatMap((person) => [person.name ?? '', person.address]), ...texts].some((value) =>
    value.toLowerCase().includes(query),
  );
}

/** The last line of the newest message, once it was loaded: "Jij: …" for yours, as on iOS; else the subject. */
function previewOf(thread: EmailThread) {
  const last = latestMessage(thread);
  const body = last ? email.state.value.bodies[last.id] : null;
  if (!last || !body) return null;
  const { note, forwarded } = splitForward(body.text);
  const line = note.split('\n').map((part) => part.trim()).filter(Boolean).join(' ') || (forwarded ? EMAIL_FORWARDED_MESSAGE : '');
  if (!line) return null;
  return last.isFromMe ? `${EMAIL_YOU}: ${line}` : line;
}

function select(threadId: string | null) {
  const query = { ...route.query };
  if (threadId) query[QUERY_KEY] = threadId;
  else delete query[QUERY_KEY];
  router.replace({ query });
}

function open(threadId: string) {
  problem.value = null;
  select(threadId);
}

function remove(threadId: string) {
  removeAll([threadId]);
}

function removeAll(threadIds: string[]) {
  if (!threadIds.length) return;
  problem.value = null;
  if (selectedThreadId.value && threadIds.includes(selectedThreadId.value)) select(null);
  clearTimeout(undoTimer);
  undoThreadIds.value = threadIds;
  undoTimer = setTimeout(() => (undoThreadIds.value = []), UNDO_MS);
  for (const threadId of threadIds) email.deleteThread(threadId, (message) => (problem.value = message));
}

function undo() {
  const threadIds = undoThreadIds.value;
  clearTimeout(undoTimer);
  undoThreadIds.value = [];
  for (const threadId of threadIds) email.undoDelete(threadId);
}

function startSelecting() {
  chosenIds.value = [];
  isSelecting.value = true;
}

function stopSelecting() {
  isSelecting.value = false;
  chosenIds.value = [];
}

function toggleChosen(threadId: string) {
  chosenIds.value = chosenIds.value.includes(threadId)
    ? chosenIds.value.filter((chosen) => chosen !== threadId)
    : [...chosenIds.value, threadId];
}

function toggleAllChosen() {
  const all = rows.value.map((thread) => thread.id);
  chosenIds.value = chosenIds.value.length === all.length ? [] : all;
}

function deleteChosen() {
  // In the order of the list, so "Ongedaan maken" puts them back as they were.
  const threadIds = rows.value.map((thread) => thread.id).filter((id) => chosenIds.value.includes(id));
  stopSelecting();
  removeAll(threadIds);
}

/** A click on a row opens it, or chooses it while selecting. */
function clickRow(threadId: string) {
  if (isSelecting.value) toggleChosen(threadId);
  else open(threadId);
}

// What left the list (a search, deleted elsewhere) is no longer chosen.
watch(rows, (threads) => {
  const shown = new Set(threads.map((thread) => thread.id));
  if (chosenIds.value.some((id) => !shown.has(id))) chosenIds.value = chosenIds.value.filter((id) => shown.has(id));
});

function handleAction(thread: EmailThread, action: 'read' | 'pin' | 'mute' | 'delete') {
  if (action === 'read') email.markRead(thread.id);
  else if (action === 'pin') marks.togglePin(thread, pinned.value.length);
  else if (action === 'mute') marks.toggleMute(thread);
  else remove(thread.id);
}

function unpin(threadId: string) {
  const thread = email.threadById(threadId);
  if (thread) marks.togglePin(thread, pinned.value.length);
}

/** The … at the top, as on iOS: select several, read them all, the bin and your account. */
const moreItems = computed<PaveMenuItem[]>(() => [
  ...(rows.value.length ? [{ id: 'select', label: SELECT, icon: 'IconCheckCircleSolid' as const }] : []),
  { id: 'read', label: MESSAGES_MARK_ALL_READ, icon: 'IconEnvelopeOpenSolid', isDisabled: !email.unreadCount.value },
  {
    id: 'trash',
    label: marks.state.value.deleted.length ? EMAIL_RECENTLY_DELETED_COUNT(marks.state.value.deleted.length) : EMAIL_RECENTLY_DELETED,
    icon: 'IconTrash',
  },
  { id: 'account', label: EMAIL_ACCOUNT_BUTTON, icon: 'IconEnvelopeSolid', startsSection: true },
]);

function chooseMore(id: string) {
  if (id === 'select') startSelecting();
  else if (id === 'read') markAllRead();
  else if (id === 'trash') isTrashOpen.value = true;
  else isAccountOpen.value = true;
}

function markAllRead() {
  for (const thread of email.threads.value) if (isThreadUnread(thread)) email.markRead(thread.id);
}

onMounted(() => {
  marks.load();
  email.load();
  if (chatLock.state.value.status === 'idle') chatLock.load();
});
onBeforeUnmount(() => clearTimeout(undoTimer));
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView :seeing="seeing" :pill="{ label: MESSAGES_TITLE, icon: 'IconEnvelopeSolid' }">
      <template #empty>
        <main class="quiet-scroll flex min-h-0 flex-1 flex-col bg-surface">
          <!-- As on iOS: the title, the … for the rest, and a round plus for a new message. -->
          <LayoutPageHeader :title="MESSAGES_TITLE" width="max-w-[68.375rem]">
            <template #end>
              <button
                v-if="isSelecting"
                type="button"
                class="flex h-10 items-center rounded-full bg-white px-4 text-sm font-medium text-brand shadow-sm hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                @click="stopSelecting"
              >
                {{ SELECT_DONE }}
              </button>
              <template v-else-if="email.hasAccount.value">
                <PaveMenu :items="moreItems" :label="EMAIL_MORE" @select="chooseMore">
                  <span class="flex size-10 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-tile">
                    <PaveAssetIcon name="IconEllipsis" class="size-4.5" />
                  </span>
                </PaveMenu>
                <button
                  type="button"
                  :aria-label="EMAIL_NEW_MESSAGE"
                  :title="EMAIL_NEW_MESSAGE"
                  class="flex size-10 items-center justify-center rounded-full bg-brand text-white shadow-sm hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  @click="isComposeOpen = true"
                >
                  <PaveAssetIcon name="IconPlus" class="size-4.5" />
                </button>
              </template>
            </template>
          </LayoutPageHeader>

          <div class="mx-auto flex min-h-0 w-full max-w-300 flex-1 gap-5 px-4 pb-[max(9rem,var(--ayla-float-height,9rem))] pt-5 sm:px-13.25">
            <LayoutEmptyState
              v-if="!email.state.value.isAvailable"
              icon="IconEnvelopeSolid"
              :title="MESSAGES_TITLE"
              :message="MESSAGES_UNAVAILABLE"
              class="flex-1 py-16"
            />
            <EmailListSkeleton v-else-if="status === 'idle' || status === 'loading'" />

            <!-- No mailbox yet: connect one. -->
            <div v-else-if="!email.hasAccount.value" class="flex flex-1 flex-col items-center gap-4 py-16">
              <LayoutEmptyState icon="IconEnvelopeSolid" :title="MESSAGES_NO_ACCOUNT_TITLE" :message="MESSAGES_NO_ACCOUNT_MESSAGE" />
              <button
                type="button"
                class="h-11 rounded-xl bg-brand px-5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                @click="isAccountOpen = true"
              >
                {{ MESSAGES_CONNECT }}
              </button>
            </div>

            <template v-else>
              <!-- The list: search, the pinned ones as big photos, then every conversation in one panel. -->
              <div
                :class="selected ? 'max-lg:hidden' : ''"
                class="flex w-full min-w-0 flex-col gap-3 lg:w-96 lg:shrink-0"
                @keydown.esc="isSelecting && stopSelecting()"
              >
                <label :for="searchId" class="flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-3.5 shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand">
                  <PaveAssetIcon name="IconSearch" class="size-4 shrink-0 text-subtle" />
                  <span class="sr-only">{{ MESSAGES_SEARCH }}</span>
                  <input :id="searchId" v-model="searchText" type="search" :placeholder="MESSAGES_SEARCH" class="min-w-0 flex-1 bg-transparent text-sm text-heading outline-none placeholder:text-subtle" />
                </label>

                <p v-if="problem || email.state.value.problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
                  {{ problem ?? email.state.value.problem }}
                </p>

                <div :aria-label="MESSAGES_LIST" class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-b-2xl">
                  <EmailPinnedGrid
                    v-if="pinned.length"
                    :threads="pinned"
                    :selected-id="selectedThreadId"
                    :inert="isSelecting"
                    :class="isSelecting ? 'opacity-40' : ''"
                    @open="open"
                    @unpin="unpin"
                    @delete="remove"
                  />
                  <LayoutEmptyState
                    v-if="isEmpty"
                    :icon="isFiltered ? 'IconSearch' : 'IconEnvelopeOpenSolid'"
                    :title="isFiltered ? MESSAGES_NONE_FOUND_TITLE : MESSAGES_EMPTY_TITLE"
                    :message="isFiltered ? MESSAGES_NONE_FOUND_MESSAGE : MESSAGES_EMPTY_MESSAGE"
                    class="py-16"
                  />
                  <template v-else>
                    <section v-for="section in sections" :key="section.title" :aria-label="section.title">
                      <h3 class="mb-1.5 px-4 text-[0.8125rem] font-medium text-subtle">{{ section.title }}</h3>
                      <ul class="overflow-hidden rounded-2xl bg-white shadow-sm">
                        <li v-for="thread in section.threads" :key="thread.id" class="group/li">
                          <EmailListRow
                            :thread="thread"
                            :preview="isHidden(thread) ? null : previewOf(thread)"
                            :is-selected="selectedThreadId === thread.id"
                            :is-pinned="marks.isPinned(thread)"
                            :is-muted="marks.isMuted(thread)"
                            :is-locked="marks.isLocked(thread)"
                            :can-pin="pinned.length < EMAIL_MAX_PINNED"
                            :is-selecting="isSelecting"
                            :is-chosen="chosenIds.includes(thread.id)"
                            @open="clickRow(thread.id)"
                            @action="handleAction(thread, $event)"
                          />
                        </li>
                      </ul>
                    </section>
                  </template>
                </div>
                <NotificationSelectionBar
                  v-if="isSelecting"
                  :count="chosenIds.length"
                  :total="rows.length"
                  :hint="MESSAGES_SELECT_HINT"
                  @toggle-all="toggleAllChosen"
                  @delete="deleteChosen"
                />
              </div>

              <!-- The open conversation on its own card, as a chat. -->
              <section :class="selected ? '' : 'max-lg:hidden'" class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
                <EmailThreadPane
                  v-if="selectedThreadId"
                  :key="selectedThreadId"
                  :thread-id="selectedThreadId"
                  @back="select(null)"
                  @delete="remove(selectedThreadId)"
                  @open-thread="open"
                />
                <LayoutEmptyState v-else icon="IconEnvelopeOpenSolid" :title="MESSAGES_PICK_TITLE" :message="MESSAGES_PICK_MESSAGE" class="h-full justify-center" />
              </section>
            </template>
          </div>

          <Transition name="motion-toast">
            <AylaUndoToast v-if="undoThreadIds.length" :message="EMAIL_DELETED_COUNT(undoThreadIds.length)" in-corner @undo="undo" />
          </Transition>
          <EmailAccountDialog v-model:open="isAccountOpen" />
          <EmailTrashDialog v-model:open="isTrashOpen" />
          <EmailComposeDialog v-model:open="isComposeOpen" @sent="(threadId) => threadId && select(threadId)" />
        </main>
      </template>
    </AylaChatView>
  </div>
</template>
