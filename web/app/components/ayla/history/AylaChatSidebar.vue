<script setup lang="ts">
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Conversation } from '~/types/ayla';

const CLOCK_INTERVAL_MS = 60_000;

const route = useRoute();
const chats = useAylaChats();
const conversation = useAylaConversation();
const lock = useAylaChatLock();

// The panel is as wide as the user pulls it (the handle on its right edge or the arrow keys), kept in this browser.
const DEFAULT_WIDTH = 266;
const MIN_WIDTH = 220;
const MAX_WIDTH = 480;
const KEY_STEP = 16;
const WIDTH_KEY = 'pave-chat-panel-width';
const width = ref(DEFAULT_WIDTH);
let dragStart: { x: number; width: number } | null = null;

function clampWidth(value: number) {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));
}

function saveWidth() {
  try {
    localStorage.setItem(WIDTH_KEY, String(width.value));
  } catch {
    // Not remembered, still resizes.
  }
}

function startResize(event: PointerEvent) {
  dragStart = { x: event.clientX, width: width.value };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function resize(event: PointerEvent) {
  if (dragStart) width.value = clampWidth(dragStart.width + event.clientX - dragStart.x);
}

function stopResize() {
  if (!dragStart) return;
  dragStart = null;
  saveWidth();
}

function resizeWithKeys(event: KeyboardEvent) {
  const change = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[event.key];
  if (change === undefined && event.key !== 'Home') return;
  event.preventDefault();
  width.value = change === undefined ? DEFAULT_WIDTH : clampWidth(width.value + change);
  saveWidth();
}

function startFreshChat() {
  projects.state.value.newChatProjectId = null;
  closeDrawer();
  // On a page with Ayla's chat the link may point at the page you are on already: the chat starts fresh here.
  if (isOnScreenChat(route)) {
    conversation.startNew();
    conversation.focusComposer();
  }
}
const projects = useAylaProjects();
const { isDrawerOpen, isCollapsed, setCollapsed, closeDrawer } = useAylaPanel();

const search = useAylaSearch();
const actionError = ref<string | null>(null);
// Locking a chat: the question first, then the PIN when the account has none yet.
const lockTarget = ref<Conversation | null>(null);
const isMakingPin = ref(false);
const pinError = ref<string | null>(null);
const lockConfirmRef = useTemplateRef<{ open: () => void }>('lockConfirm');
const asideRef = useTemplateRef<HTMLElement>('aside');
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
let channel: RealtimeChannel | null = null;
let isUnmounted = false;
let clockTimer: ReturnType<typeof setInterval> | undefined;
// The groups and times move along with the clock, so a chat from before midnight moves to "Gisteren".
const now = ref(new Date());
const openMenu = useAylaOpenMenu();

// Like ChatGPT: first the question, then the chat simply leaves the list. No message and no undo.
const deleteTarget = ref<Conversation | null>(null);
const deleteConfirmRef = useTemplateRef<{ open: () => void }>('deleteConfirm');

// "Selecteren" in a chat's menu (iOS AylaChatList): checkboxes on the chats, and a bar under the list that pins or
// deletes the chosen ones in one go.
const selection = useAylaChatSelection();
const deleteManyConfirmRef = useTemplateRef<{ open: () => void }>('deleteManyConfirm');
const isDeletingMany = ref(false);

// On a page with Ayla's chat the open chat is the one in the page, not one in the address.
const activeId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : isOnScreenChat(route) ? conversation.state.value.conversationId : null,
);
const shownConversations = computed(() => chats.visibleConversations.value);
const sections = computed(() => groupConversations(shownConversations.value, now.value));
// Vastgezet first, then Projecten, then one "Recent" group (all the other chats, newest first), like ChatGPT.
const pinnedSections = computed(() => sections.value.filter((section) => section.kind === 'pinned'));
// "Vastgezet" also shows when only a project is pinned.
const hasPinnedProjects = computed(() => projects.state.value.projects.some((project) => project.pinnedAt));
const pinnedGroups = computed(() =>
  pinnedSections.value.length
    ? pinnedSections.value
    : hasPinnedProjects.value
      ? [{ kind: 'pinned', title: AYLA_SECTION_TITLES.pinned, conversations: [] as Conversation[] }]
      : [],
);
const recentSections = computed(() => {
  // Chats in a project show under the project; searching still finds them.
  const conversations = sections.value
    .filter((section) => section.kind !== 'pinned')
    .flatMap((section) => section.conversations)
    .filter((conversation) => !projects.state.value.chatProjects[conversation.id]);
  return conversations.length ? [{ kind: 'recent', title: AYLA_RECENT, conversations }] : [];
});
const transcript = computed(() => {
  const state = conversation.state.value;
  const isOpenChat = Boolean(activeId.value) && state.conversationId === activeId.value;
  return isOpenChat ? state.messages : [];
});
// The plan of the open chat (or of the new chat about to start in one): its steps take the place of the chats, and
// the pill above them goes to the chats and back.
const plans = usePlans();
const chatPlan = computed(() => plans.planOfChat(activeId.value));
const showsChats = ref(false);
// Asked Ayla for a plan: while she writes it and it is saved, its place already shows that she is making it.
const lastQuestion = computed(() => transcript.value.findLast((message) => message.role === 'user')?.text ?? '');
const isMakingPlan = computed(
  () =>
    !chatPlan.value &&
    asksForNewPlan(lastQuestion.value) &&
    (conversation.state.value.isWriting || (Boolean(activeId.value) && plans.state.value.makingPlanFor === activeId.value)),
);
const hasPlan = computed(() => Boolean(chatPlan.value) || isMakingPlan.value);
const showsSteps = computed(() => hasPlan.value && !showsChats.value);
// The plan Ayla just made in this chat: its steps come in one after another.
const freshPlanId = ref<string | null>(null);
// Another chat or a plan that was just made: its steps show first, and a folded panel opens for a new plan.
watch([activeId, () => chatPlan.value?.id], ([id, planId], [previousId, previousPlanId]) => {
  showsChats.value = false;
  const isNewPlan = Boolean(planId) && !previousPlanId && id === previousId;
  freshPlanId.value = isNewPlan ? (planId ?? null) : null;
  if (isNewPlan && isCollapsed.value) setCollapsed(false);
});
watch(showsChats, () => (freshPlanId.value = null));
const status = computed(() => chats.state.value.status);
const hasNoChats = computed(() => status.value === 'ready' && chats.visibleConversations.value.length === 0);

function removeChat(item: Conversation) {
  actionError.value = null;
  deleteTarget.value = item;
  deleteConfirmRef.value?.open();
}

async function confirmDelete() {
  const item = deleteTarget.value;
  deleteTarget.value = null;
  if (!item) return;
  chats.hide(item.id);
  if (activeId.value === item.id) await navigateTo(newChatPath(route));
  const { isFailed } = await chats.deleteHidden(item.id);
  if (isFailed) actionError.value = AYLA_DELETE_FAILED;
}

// Only chats still in the list count: one that was deleted or locked elsewhere meanwhile is no longer chosen.
const chosen = computed(() =>
  chats.visibleConversations.value.filter((item) => selection.ids.value.includes(item.id) && !lock.isLocked(item.id)),
);
const areAllChosenPinned = computed(() => chosen.value.length > 0 && chosen.value.every((item) => item.pinnedAt));

/** Pins the chosen chats, or unpins them when all of them are pinned already (as on iOS). */
async function pinChosen() {
  actionError.value = null;
  const makePinned = !areAllChosenPinned.value;
  const items = chosen.value.filter((item) => Boolean(item.pinnedAt) !== makePinned);
  selection.stop();
  const results = await Promise.all(items.map((item) => chats.setPinned(item.id, makePinned)));
  if (results.some((result) => result.isFailed)) actionError.value = AYLA_PIN_FAILED;
}

/** One chat asks with its name, as from its own menu; several ask once for all of them. */
function askToDeleteChosen() {
  actionError.value = null;
  if (chosen.value.length === 1) {
    const item = chosen.value[0]!;
    selection.stop();
    removeChat(item);
  } else if (chosen.value.length > 1) {
    deleteManyConfirmRef.value?.open();
  }
}

async function confirmDeleteMany() {
  const items = chosen.value;
  selection.stop();
  if (!items.length) return;
  isDeletingMany.value = true;
  for (const item of items) chats.hide(item.id);
  if (items.some((item) => item.id === activeId.value)) await navigateTo(newChatPath(route));
  const results = await Promise.all(items.map((item) => chats.deleteHidden(item.id)));
  isDeletingMany.value = false;
  if (results.some((result) => result.isFailed)) actionError.value = AYLA_SELECT_DELETE_FAILED;
}

// Another page, or the steps of a plan in place of the chats: selecting is over.
watch([() => route.path, () => showsSteps.value], () => selection.stop());

async function togglePin(item: Conversation) {
  actionError.value = null;
  const { isFailed } = await chats.setPinned(item.id, !item.pinnedAt);
  if (isFailed) actionError.value = AYLA_PIN_FAILED;
}

async function renameChat(item: Conversation, title: string) {
  actionError.value = null;
  const { isFailed } = await chats.rename(item.id, title);
  if (isFailed) actionError.value = AYLA_RENAME_FAILED;
}

function askToLock(item: Conversation) {
  actionError.value = null;
  lockTarget.value = item;
  lockConfirmRef.value?.open();
}

async function confirmLock() {
  if (lock.state.value.hasPin) await lockSelected();
  else {
    pinError.value = null;
    isMakingPin.value = true;
  }
}

async function makePin(pin: string) {
  const { isFailed } = await lock.createPin(pin);
  if (isFailed) {
    pinError.value = AYLA_PINCODE_FAILED;
    return;
  }
  isMakingPin.value = false;
  await lockSelected();
}

async function lockSelected() {
  const item = lockTarget.value;
  if (!item) return;
  const { isFailed } = await lock.lockChat(item.id);
  lockTarget.value = null;
  if (isFailed) actionError.value = AYLA_LOCK_FAILED;
  else if (activeId.value === item.id) await navigateTo(newChatPath(route));
}

// The drawer becomes visible at once (so it can take the focus) and hidden only after it has slid out.
const asideClass = computed(() => {
  if (isDrawerOpen.value) return 'visible translate-x-0 shadow-xl transition-[translate]';
  if (isCollapsed.value) return 'invisible -translate-x-full transition-[translate,visibility]';
  return 'invisible -translate-x-full transition-[translate,visibility] md:visible md:static md:translate-x-0';
});

function getFocusable() {
  return Array.from(asideRef.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
}

// Keeps Tab inside the drawer while it is open.
function trapFocus(event: KeyboardEvent) {
  if (!isDrawerOpen.value || event.key !== 'Tab') return;
  const focusable = getFocusable();
  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
}

function closeDrawerAndReturnFocus() {
  if (!isDrawerOpen.value) return;
  closeDrawer();
  // Back to the logo that opened it: the menu logo on small screens, Ayla's logo on wider ones.
  const openers = Array.from(document.querySelectorAll<HTMLElement>('[data-panel-opener], [data-menu-opener]'));
  openers.find((opener) => opener.offsetParent !== null)?.focus();
}

watch(isDrawerOpen, async (isOpen) => {
  if (!isOpen) return;
  await nextTick();
  getFocusable()[0]?.focus();
});

onMounted(async () => {
  clockTimer = setInterval(() => {
    if (openMenu.openCount.value === 0) now.value = new Date();
  }, CLOCK_INTERVAL_MS);
  try {
    width.value = clampWidth(Number(localStorage.getItem(WIDTH_KEY)) || DEFAULT_WIDTH);
  } catch {
    width.value = DEFAULT_WIDTH;
  }
  await Promise.all([chats.load(), lock.load(), plans.state.value.status === 'idle' ? plans.load(true) : null]);
  const subscribed = await chats.subscribe();
  // Closed again while the chats were loading: do not leave this channel open.
  if (isUnmounted) chats.unsubscribe(subscribed);
  else channel = subscribed;
});

onBeforeUnmount(() => {
  isUnmounted = true;
  clearInterval(clockTimer);
  chats.unsubscribe(channel);
  channel = null;
});
</script>

<template>
  <div class="contents">
    <Transition name="motion-fade">
      <div v-if="isDrawerOpen" class="fixed inset-0 z-30 bg-ink/40" aria-hidden="true" @click="closeDrawer" />
    </Transition>
    <aside
      ref="aside"
      aria-label="Chatgeschiedenis"
      :role="isDrawerOpen ? 'dialog' : undefined"
      :aria-modal="isDrawerOpen ? 'true' : undefined"
      :class="[asideClass, { 'md:hidden': isCollapsed && !isDrawerOpen }]"
      :style="{ '--ayla-sidebar-w': `${width}px` }"
      class="quiet-scroll fixed inset-y-0 left-0 z-40 flex w-66.5 flex-col border-r md:w-(--ayla-sidebar-w) border-rail-line bg-sidebar duration-(--duration-spring) ease-(--ease-out-ui) motion-reduce:transition-none"
      @keydown.esc="selection.isSelecting.value ? selection.stop() : closeDrawerAndReturnFocus()"
      @keydown="trapFocus"
    >
      <!-- The steps of a plan end where Figma puts the line above the messages (1363:2668, 368 px from the top). -->
      <div
        :class="[
          transcript.length ? 'border-b border-rail-line' : '',
          !transcript.length ? 'min-h-0 flex-1' : hasPlan ? 'h-92 shrink-0' : 'h-76.75 shrink-0',
        ]"
        class="flex flex-col transition-[height] duration-(--duration-base) ease-(--ease-out-ui)"
      >
        <div class="flex items-center pl-5.5 pr-5.25 pt-4.75">
          <NuxtLink
            :to="newChatPath(route)"
            class="flex flex-1 items-center gap-2 rounded-md text-sm font-medium text-heading focus-visible:outline-2 focus-visible:outline-brand"
            @click="startFreshChat"
          >
            <PaveAssetIcon name="IconCompose" class="size-4 text-brand" />
            {{ AYLA_NEW_CHAT }}
          </NuxtLink>
          <button
            type="button"
            aria-haspopup="dialog"
            title="⌘K"
            aria-keyshortcuts="Meta+K Control+K"
            class="flex size-6 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-brand"
            @click="search.open()"
          >
            <PaveAssetIcon name="IconSearch" class="size-3.5 text-brand" />
            <span class="sr-only">{{ AYLA_SEARCH_CHATS }}</span>
          </button>
          <button
            type="button"
            class="ml-1.75 flex size-6 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-brand"
            @click="isDrawerOpen ? closeDrawerAndReturnFocus() : setCollapsed(true)"
          >
            <PaveAssetIcon name="IconSidebar" class="size-4 text-brand" />
            <span class="sr-only">{{ AYLA_CLOSE_PANEL }}</span>
          </button>
        </div>

        <!-- In a plan's chat the steps take the place of the chats, under a pill to the chats (Figma FEDDIES 1363:2656). -->
        <!-- The steps and the chats take each other's place sideways: the chats come from the left, where the pill points. -->
        <div class="flex min-h-0 flex-1 flex-col" :style="{ '--slide-from': showsSteps ? 1 : -1 }">
        <Transition name="motion-slide" mode="out-in">
        <div v-if="showsSteps" key="steps" class="flex min-h-0 flex-1 flex-col">
          <button
            type="button"
            :aria-label="PLAN_TO_CHATS_LABEL"
            class="mx-auto mt-3.5 flex h-6.5 items-center gap-2.5 rounded-pill px-3 font-heading text-pill font-semibold text-heading hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
            @click="showsChats = true"
          >
            <PaveAssetIcon name="IconArrowLeft" class="size-3" />
            {{ PLAN_TO_CHATS }}
          </button>
          <div class="flex min-h-0 flex-1 flex-col pb-4 pl-5 pr-5.25 pt-3.5">
            <Transition name="motion-fade" mode="out-in">
              <PlanChatPanel v-if="chatPlan" :key="chatPlan.id" :plan="chatPlan" :is-fresh="chatPlan.id === freshPlanId" />
              <PlanMakingSteps v-else />
            </Transition>
          </div>
        </div>

        <div v-else key="chats" class="min-h-0 flex-1 space-y-5.25 overflow-y-auto px-5.5 pb-4" :class="chatPlan ? 'pt-3.5' : 'pt-9.5'">
          <!-- Back to the steps of this chat's plan, in the same place as the pill to the chats. -->
          <button
            v-if="chatPlan"
            type="button"
            :aria-label="PLAN_TO_STEPS_LABEL(chatPlan.name)"
            class="mx-auto flex h-6.5 items-center gap-2.5 rounded-pill px-3 font-heading text-pill font-semibold text-heading hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
            @click="showsChats = false"
          >
            {{ PLAN_TO_STEPS }}
            <PaveAssetIcon name="IconArrowLeft" class="size-3 rotate-180" />
          </button>
          <p v-if="actionError" role="alert" class="text-sm text-danger">{{ actionError }}</p>
          <p v-if="status === 'loading' || status === 'idle'" class="text-sm text-subtle">{{ AYLA_CHATS_LOADING }}</p>
          <AylaNotice
            v-else-if="status === 'failed'"
            :message="AYLA_CHATS_UNAVAILABLE"
            :action-label="AYLA_RETRY"
            @action="chats.load"
          />
          <div v-else-if="hasNoChats" class="text-sm">
            <p class="font-medium text-heading">{{ AYLA_NO_CHATS }}</p>
            <p class="mt-1 text-subtle">{{ AYLA_NO_CHATS_BODY }}</p>
          </div>

          <!-- Vastgezet: pinned projects first, then pinned chats. -->
          <AylaChatSection
            v-for="section in pinnedGroups"
            :key="section.kind"
            :title="section.title"
            :conversations="section.conversations"
            :active-id="activeId"
            :can-pin="chats.state.value.canPin"
            :now="now"
            collapse-key="pinned"
            show-icons
            @open="closeDrawer"
            @toggle-pin="togglePin"
            @rename="renameChat"
            @remove="removeChat"
            @lock="askToLock"
          >
            <AylaProjectList
              mode="pinned"
              :conversations="chats.visibleConversations.value"
              :can-pin="chats.state.value.canPin"
              :now="now"
              @open="closeDrawer"
              @toggle-pin="togglePin"
              @rename="renameChat"
              @remove="removeChat"
              @lock="askToLock"
            />
          </AylaChatSection>

          <AylaProjectList
            mode="rest"
            :conversations="chats.visibleConversations.value"
            :can-pin="chats.state.value.canPin"
            :now="now"
            @open="closeDrawer"
            @toggle-pin="togglePin"
            @rename="renameChat"
            @remove="removeChat"
            @lock="askToLock"
          />

          <AylaChatSection
            v-for="section in recentSections"
            :key="section.kind"
            :title="section.title"
            :conversations="section.conversations"
            :active-id="activeId"
            :can-pin="chats.state.value.canPin"
            :now="now"
            collapse-key="recent"
            @open="closeDrawer"
            @toggle-pin="togglePin"
            @rename="renameChat"
            @remove="removeChat"
            @lock="askToLock"
          />
        </div>
        </Transition>
        </div>

        <!-- Selecting: what to do with the chosen chats. A solid strip, so the chats never shine through the buttons. -->
        <div
          v-if="selection.isSelecting.value && !showsSteps"
          role="group"
          :aria-label="AYLA_SELECT_BAR_LABEL"
          class="flex shrink-0 flex-col gap-2 border-t border-rail-line bg-sidebar px-4 pb-3 pt-2.5"
        >
          <div class="flex items-center gap-2">
            <p role="status" class="min-w-0 flex-1 text-xs font-medium text-subtle">
              {{ chosen.length ? AYLA_SELECT_COUNT(chosen.length) : AYLA_SELECT_HINT }}
            </p>
            <button
              type="button"
              class="min-h-8 shrink-0 rounded-lg px-2 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
              @click="selection.stop()"
            >
              {{ AYLA_SELECT_DONE }}
            </button>
          </div>
          <div class="flex gap-2">
            <button
              v-if="chats.state.value.canPin"
              type="button"
              :disabled="!chosen.length"
              class="flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-tint px-2 text-sm font-medium text-brand hover:bg-drop focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
              @click="pinChosen"
            >
              <PaveAssetIcon :name="areAllChosenPinned ? 'IconBookmarkSlashSolid' : 'IconBookmarkSolid'" class="size-3.5" />
              <span class="truncate">{{ areAllChosenPinned ? AYLA_UNPIN : AYLA_PIN }}</span>
            </button>
            <button
              type="button"
              :disabled="!chosen.length || isDeletingMany"
              class="flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-danger px-2 text-sm font-medium text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
              @click="askToDeleteChosen"
            >
              <PaveAssetIcon name="IconTrash" class="size-3.5" />
              <span class="truncate">{{ AYLA_SELECT_DELETE(chosen.length) }}</span>
            </button>
          </div>
        </div>
      </div>

      <AylaTranscript
        v-if="transcript.length"
        :messages="transcript"
        :is-writing="conversation.state.value.isWriting"
        @edit-question="conversation.changeLastTurn('editQuestion')"
      />
      <div
        role="separator"
        aria-orientation="vertical"
        tabindex="0"
        :aria-label="AYLA_PANEL_RESIZE"
        :aria-valuenow="width"
        :aria-valuemin="MIN_WIDTH"
        :aria-valuemax="MAX_WIDTH"
        class="absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize touch-none hover:bg-brand/20 focus-visible:bg-brand/30 focus-visible:outline-none md:block"
        @pointerdown="startResize"
        @pointermove="resize"
        @pointerup="stopResize"
        @pointercancel="stopResize"
        @dblclick="((width = DEFAULT_WIDTH), saveWidth())"
        @keydown="resizeWithKeys"
      />
    </aside>


    <LayoutConfirmSheet
      ref="lockConfirm"
      :title="AYLA_LOCK_QUESTION"
      :message="AYLA_LOCK_BODY"
      :confirm-label="AYLA_LOCK_CONFIRM"
      is-calm
      @confirm="confirmLock"
    />
    <AylaPinDialog v-if="isMakingPin" mode="create" :error="pinError" @complete="makePin" @close="isMakingPin = false" />

    <LayoutConfirmSheet
      ref="deleteConfirm"
      :title="AYLA_DELETE_QUESTION"
      :message="deleteTarget ? getDeleteChatMessage(deleteTarget.title) : undefined"
      :confirm-label="AYLA_DELETE_CONFIRM"
      @confirm="confirmDelete"
    />
    <LayoutConfirmSheet
      ref="deleteManyConfirm"
      :title="AYLA_SELECT_DELETE_QUESTION(chosen.length)"
      :message="AYLA_SELECT_DELETE_MESSAGE(chosen.length)"
      :confirm-label="AYLA_SELECT_DELETE(chosen.length)"
      @confirm="confirmDeleteMany"
    />
  </div>
</template>
