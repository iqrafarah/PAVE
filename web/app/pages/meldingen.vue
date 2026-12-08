<script setup lang="ts">
import type { PaveMenuItem } from '~/types/menu';
import type { NotificationEntry, NotificationTab, ReviewOutcome } from '~/types/notifications';

// The inbox as on a desktop mail app: the list on the left, the opened notification on the right (on a small screen one
// at a time). Which one is open is in the address (?melding=), so the back button and a link from the banner work.
// As on iOS: a chat opens straight away, deleting moves a notification to "Recent verwijderd" for 7 days, and after
// judging a request the list comes back with what was done. E-mail is not here: it has its own page, Berichten.
useHead({ title: `${NOTIFICATIONS_TITLE} - PAVE` });
definePageMeta({ showsChats: true });
useScreenChat();

const UNDO_MS = 5000;
const RESOLVED_MS = 4000;
const QUERY_KEY = 'melding';

const route = useRoute();
const router = useRouter();
const notifications = useNotifications();
const vault = useVault();
const fair = useFairInvitations();
const tab = ref<NotificationTab>('all');
const searchText = ref('');
const isTrashOpen = ref(false);
const openedItemId = ref<string | null>(null);
const editedItemId = ref<string | null>(null);
const requestedItemId = ref<string | null>(null);
// The notifications just deleted (a chat with several is one row), while "Ongedaan maken" is on screen, and how many
// rows that was.
const undoIds = ref<string[]>([]);
const undoRowCount = ref(0);
// "Selecteren" in the …: ticks before the rows, and a bar under the list that deletes the chosen ones in one go. By the
// id of each row's newest notification, as the list shows it.
const isSelecting = ref(false);
const chosenIds = ref<string[]>([]);
const resolved = ref<string | null>(null);
const problem = ref<string | null>(null);
let undoTimer: ReturnType<typeof setTimeout> | undefined;
let resolvedTimer: ReturnType<typeof setTimeout> | undefined;

const state = computed(() => notifications.state.value);
const inbox = computed(() => inboxOf(state.value.notifications));
const kinds = computed(() => availableKinds(state.value.audience, inbox.value));
const shownInbox = computed(() => applyNotificationFilter(inbox.value, kinds.value, { tab: 'all', searchText: '' }));
const visible = computed(() =>
  applyNotificationFilter(inbox.value, kinds.value, { tab: tab.value, searchText: searchText.value }),
);
const sections = computed(() => groupEntries(visible.value));
const visibleEntries = computed(() => sections.value.flatMap((section) => section.entries));
const unreadCount = computed(() => shownInbox.value.filter((entry) => entry.isUnread).length);
const trash = computed(() => trashOf(state.value.notifications));
const isFiltered = computed(() => Boolean(searchText.value.trim()));
/** The fair's invitations above the list, under Alles and Werk, while not searching (iOS). */
const showsFair = computed(
  () => !isFiltered.value && !isSelecting.value && tabShowsApplications(tab.value) && fair.shown.value.length > 0,
);
/** "Van werkgevers" under the fair, on the same tabs and also not while searching (iOS). */
const applications = useApplications();
const showsEmployers = computed(
  () =>
    !isFiltered.value &&
    !isSelecting.value &&
    tabShowsApplications(tab.value) &&
    arrivedInvitations(applications.state.value.drafts).length > 0,
);
/** Nothing at all, on any tab: one "Je bent helemaal bij" in the middle of the card, without the list and the tabs. */
const isAllCaughtUp = computed(
  () =>
    state.value.status === 'ready' &&
    !inbox.value.length &&
    !fair.shown.value.length &&
    !arrivedInvitations(applications.state.value.drafts).length,
);
/** "Je bent helemaal bij", or what the tab is for. */
const emptyText = computed(() => {
  switch (tab.value) {
    case 'applications':
      return { title: NOTIFICATIONS_EMPTY_APPLICATIONS_TITLE, message: NOTIFICATIONS_EMPTY_APPLICATIONS_MESSAGE };
    case 'evidence':
      return { title: NOTIFICATIONS_EMPTY_EVIDENCE_TITLE, message: NOTIFICATIONS_EMPTY_MESSAGE[state.value.audience] };
    default:
      return { title: NOTIFICATIONS_EMPTY_TITLE, message: NOTIFICATIONS_EMPTY_MESSAGE[state.value.audience] };
  }
});
const selectedId = computed(() => (typeof route.query[QUERY_KEY] === 'string' ? route.query[QUERY_KEY] : null));
const selected = computed(() => inbox.value.find((entry) => entry.id === selectedId.value) ?? null);
/** For Ayla's chat under the inbox: the page, and the notification that is open. */
const seeing = computed(() => (selected.value ? `${NOTIFICATIONS_TITLE}, open: ${selected.value.title}` : NOTIFICATIONS_TITLE));

function markEntriesRead(ids: string[]) {
  notifications.markRead(ids);
}

function markAllRead() {
  notifications.markAllRead();
}

/** The … at the top, as on iOS: select several, read them all, and "Recent verwijderd". */
const moreItems = computed<PaveMenuItem[]>(() => [
  ...(visibleEntries.value.length ? [{ id: 'select', label: SELECT, icon: 'IconCheckCircleSolid' as const }] : []),
  { id: 'read', label: NOTIFICATIONS_MARK_ALL_READ_LABEL, icon: 'IconEnvelopeOpenSolid', isDisabled: !unreadCount.value },
  { id: 'trash', label: trash.value.length ? NOTIFICATIONS_TRASH_COUNT(trash.value.length) : NOTIFICATIONS_TRASH, icon: 'IconTrash' },
]);

function chooseMore(id: string) {
  if (id === 'select') startSelecting();
  else if (id === 'read') markAllRead();
  else isTrashOpen.value = true;
}

function startSelecting() {
  chosenIds.value = [];
  isSelecting.value = true;
}

function stopSelecting() {
  isSelecting.value = false;
  chosenIds.value = [];
}

function toggleChosen(entry: NotificationEntry) {
  const id = entry.notification.id;
  chosenIds.value = chosenIds.value.includes(id) ? chosenIds.value.filter((chosen) => chosen !== id) : [...chosenIds.value, id];
}

function toggleAllChosen() {
  const all = visibleEntries.value.map((entry) => entry.notification.id);
  chosenIds.value = chosenIds.value.length === all.length ? [] : all;
}

function deleteChosen() {
  const entries = visibleEntries.value.filter((entry) => chosenIds.value.includes(entry.notification.id));
  stopSelecting();
  remove(entries.flatMap((entry) => entry.ids), entries.length);
}

// What left the list (another tab, a search, deleted elsewhere) is no longer chosen.
watch(visibleEntries, (entries) => {
  const shown = new Set(entries.map((entry) => entry.notification.id));
  if (chosenIds.value.some((id) => !shown.has(id))) chosenIds.value = chosenIds.value.filter((id) => shown.has(id));
});

function select(id: string | null) {
  const query = { ...route.query };
  if (id) query[QUERY_KEY] = id;
  else delete query[QUERY_KEY];
  router.replace({ query });
}

/** A chat opens straight away, as on iOS; everything else in the pane beside the list. */
function open(entry: NotificationEntry) {
  if (isSelecting.value) {
    toggleChosen(entry);
    return;
  }
  problem.value = null;
  markEntriesRead(entry.ids);
  const { notification } = entry;
  if (notification.kind === 'conversation' && notification.conversationId) {
    navigateTo(`/ayla/${notification.conversationId}`);
    return;
  }
  select(notification.id);
}

async function remove(ids: string[], rowCount = 1) {
  if (!ids.length) return;
  problem.value = null;
  if (selectedId.value && ids.includes(selectedId.value)) select(null);
  clearTimeout(undoTimer);
  undoIds.value = ids;
  undoRowCount.value = rowCount;
  undoTimer = setTimeout(() => (undoIds.value = []), UNDO_MS);
  const { isFailed } = await notifications.setDeleted(ids, true);
  if (!isFailed) return;
  problem.value = NOTIFICATIONS_DELETE_FAILED;
  undoIds.value = undoIds.value.filter((id) => !ids.includes(id));
}

async function restore(ids: string[]) {
  problem.value = null;
  const { isFailed } = await notifications.setDeleted(ids, false);
  if (isFailed) problem.value = NOTIFICATIONS_RESTORE_FAILED;
}

function undo() {
  const ids = undoIds.value;
  clearTimeout(undoTimer);
  undoIds.value = [];
  restore(ids);
}

function handleAction(entry: NotificationEntry, action: 'read' | 'delete') {
  if (action === 'read') markEntriesRead(entry.ids);
  else remove(entry.ids);
}

/** Back to the list, with what was done for a moment (iOS NotificationResolvedBar). */
function handleResolved(outcome: ReviewOutcome) {
  select(null);
  clearTimeout(resolvedTimer);
  resolved.value = outcome === 'verified' ? NOTIFICATIONS_RESOLVED_VERIFIED : NOTIFICATIONS_RESOLVED_REJECTED;
  resolvedTimer = setTimeout(() => (resolved.value = null), RESOLVED_MS);
}

function editFromDetails(itemId: string) {
  openedItemId.value = null;
  editedItemId.value = itemId;
}

function requestFromDetails(itemId: string) {
  openedItemId.value = null;
  requestedItemId.value = itemId;
}

// Opening a notification marks it as read, also when it is opened through a link or the banner.
watch(selected, (notification) => {
  if (!notification?.isUnread) return;
  notifications.markRead(idsOf(notification, inbox.value));
});

// The banner is for elsewhere: here the list shows what arrived.
watch(
  () => state.value.banner,
  (banner) => {
    if (banner) notifications.dismissBanner();
  },
  { immediate: true },
);

onMounted(() => {
  notifications.load();
  vault.load();
});

onBeforeUnmount(() => {
  clearTimeout(undoTimer);
  clearTimeout(resolvedTimer);
});
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView :seeing="seeing" :pill="{ label: NOTIFICATIONS_TITLE, icon: 'IconBellSolid' }">
      <template #empty>
        <main class="quiet-scroll flex min-h-0 flex-1 flex-col bg-surface">
          <!-- As on iOS: the title with the … for reading them all and the bin. -->
          <LayoutPageHeader :title="NOTIFICATIONS_TITLE" width="max-w-[68.375rem]">
            <template #end>
              <button
                v-if="isSelecting"
                type="button"
                class="flex h-10 items-center rounded-full bg-white px-4 text-sm font-medium text-brand shadow-sm hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                @click="stopSelecting"
              >
                {{ SELECT_DONE }}
              </button>
              <PaveMenu v-else :items="moreItems" :label="NOTIFICATIONS_MORE" @select="chooseMore">
                <span class="flex size-10 items-center justify-center rounded-full bg-white text-heading shadow-sm hover:bg-tile">
                  <PaveAssetIcon name="IconEllipsis" class="size-4.5" />
                </span>
              </PaveMenu>
            </template>
          </LayoutPageHeader>

          <div class="mx-auto flex min-h-0 w-full max-w-300 flex-1 gap-5 px-4 pb-[max(9rem,var(--ayla-float-height,9rem))] pt-5 sm:px-13.25">
            <!-- Nothing at all: the card stays, with "Je bent helemaal bij" in its middle. -->
            <div v-if="isAllCaughtUp" class="flex min-w-0 flex-1 flex-col gap-3">
              <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
              <NotificationAlertsCard />
              <section class="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto rounded-3xl bg-white px-6 py-16 shadow-sm">
                <LayoutEmptyState icon="IconEnvelopeOpenSolid" :title="NOTIFICATIONS_EMPTY_TITLE" :message="NOTIFICATIONS_EMPTY_MESSAGE[state.audience]" />
              </section>
            </div>

            <template v-else>
              <!-- The list: search, the tabs as a segmented control, then the sections in their panels. -->
              <div
                :class="selected ? 'max-lg:hidden' : ''"
                class="flex w-full min-w-0 flex-col gap-3 lg:w-96 lg:shrink-0"
                @keydown.esc="isSelecting && stopSelecting()"
              >
                <NotificationToolbar v-model:tab="tab" v-model:search-text="searchText" />

                <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
                <p
                  v-else-if="state.loadError && state.status === 'ready'"
                  role="alert"
                  class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected"
                >
                  {{ state.loadError }}
                </p>

                <!-- Rounded at the bottom like its panels: where it stops above Ayla, it ends as a panel, not with a cut row. -->
                <div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-b-2xl">
                  <NotificationAlertsCard />
                  <p v-if="state.status === 'idle' || state.status === 'loading'" role="status" class="p-4 text-sm text-subtle">{{ NOTIFICATIONS_LOADING }}</p>
                  <div v-else-if="state.status === 'failed'" role="alert" class="p-4 text-sm text-danger">
                    {{ state.loadError }}
                    <button type="button" class="ml-1 font-semibold underline" @click="notifications.load()">{{ NOTIFICATIONS_RETRY }}</button>
                  </div>
                  <template v-else>
                    <NotificationFairSection v-show="showsFair" />
                    <NotificationEmployerSection v-show="showsEmployers" />
                    <!-- The invitations above are what there is: no "nothing here" under them. -->
                    <LayoutEmptyState
                      v-if="!visible.length && !((showsFair || showsEmployers) && tab === 'applications')"
                      :icon="isFiltered ? 'IconSearch' : 'IconEnvelopeOpenSolid'"
                      :title="isFiltered ? NOTIFICATIONS_NONE_FOUND_TITLE : emptyText.title"
                      :message="isFiltered ? NOTIFICATIONS_NONE_FOUND_MESSAGE : emptyText.message"
                      class="py-16"
                    />
                    <NotificationList
                      v-else-if="visible.length"
                      :sections="sections"
                      :selected-id="selectedId"
                      :is-selecting="isSelecting"
                      :chosen-ids="chosenIds"
                      @open="open"
                      @action="handleAction"
                    />
                  </template>
                </div>
                <NotificationSelectionBar
                  v-if="isSelecting"
                  :count="chosenIds.length"
                  :total="visibleEntries.length"
                  :hint="NOTIFICATIONS_SELECT_HINT"
                  @toggle-all="toggleAllChosen"
                  @delete="deleteChosen"
                />
              </div>

              <!-- The opened melding on its own card. -->
              <section :class="selected ? '' : 'max-lg:hidden'" class="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
                <div class="min-h-0 flex-1 overflow-y-auto">
                  <NotificationDetail
                    v-if="selected"
                    :key="selected.id"
                    :notification="selected"
                    :on-resolved="handleResolved"
                    @back="select(null)"
                    @delete="remove(idsOf(selected, inbox))"
                    @open-item="openedItemId = $event"
                  />
                  <LayoutEmptyState v-else icon="IconBellSolid" :title="NOTIFICATIONS_PICK_TITLE" :message="NOTIFICATIONS_PICK_MESSAGE" class="h-full justify-center" />
                </div>
              </section>
            </template>
          </div>

          <Transition name="motion-toast" mode="out-in">
            <AylaUndoToast v-if="undoIds.length" :message="NOTIFICATIONS_DELETED_COUNT(undoRowCount)" in-corner @undo="undo" />
            <div
              v-else-if="resolved"
              role="status"
              :class="UNDO_TOAST_CORNER"
              class="fixed z-50 flex min-h-13 w-[calc(100%-2rem)] max-w-md items-center gap-2.5 rounded-2xl border border-card-line bg-white px-4 py-3 shadow-lg"
            >
              <PaveAssetIcon name="IconCheckCircleSolid" class="size-4.5 shrink-0 text-brand" />
              <span class="text-sm font-medium text-heading">{{ resolved }}</span>
            </div>
          </Transition>
          <NotificationTrashDialog v-model:open="isTrashOpen" :notifications="trash" @restore="restore([$event])" />
          <VaultItemDialog :item-id="openedItemId" @close="openedItemId = null" @edit="editFromDetails" @request-confirmation="requestFromDetails" />
          <VaultItemEditDialog :item-id="editedItemId" @close="editedItemId = null" />
          <VaultRequestDialog :item-id="requestedItemId" @close="requestedItemId = null" />
        </main>
      </template>
    </AylaChatView>
  </div>
</template>
