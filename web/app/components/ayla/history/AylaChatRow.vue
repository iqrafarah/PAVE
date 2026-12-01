<script setup lang="ts">
import type { Conversation, RowMenuItem } from '~/types/ayla';

const props = defineProps<{
  conversation: Conversation;
  isActive: boolean;
  canPin: boolean;
  now: Date;
  // A chat icon in front of the title (pinned chats); chats in a project and in Recent have none.
  showIcon?: boolean;
}>();

const emit = defineEmits<{
  togglePin: [];
  rename: [title: string];
  remove: [];
  lock: [];
  open: [];
}>();

const isRenaming = ref(false);
const newTitle = ref('');
const renameInputRef = useTemplateRef<HTMLInputElement>('renameInput');

const lock = useAylaChatLock();
const chats = useAylaChats();
const projects = useAylaProjects();
const route = useRoute();
const retention = useAylaChatRetention();
const selection = useAylaChatSelection();
const expiryConfirmRef = useTemplateRef<{ open: () => void }>('expiryConfirm');
// A Verval that deletes this chat sooner than now, waiting for Ja.
const pendingExpiry = ref<{ expiryDays: number | null; date: Date } | null>(null);

/**
 * On a page with Ayla's chat (Kluis, Plan, Profiel, Vacatures) a chat opens right there (?chat=<id>), as a question
 * asked there does; the page stays where it is.
 * A locked chat still goes to its own page, which asks for the PIN first.
 */
const link = computed(() =>
  isOnScreenChat(route) && !lock.isLocked(props.conversation.id)
    ? { path: route.path, query: { ...route.query, chat: props.conversation.id } }
    : `/ayla/${props.conversation.id}`,
);
// Only chats begun on the iPhone say where; chats from the web say nothing, and the watch stays hidden for now.
const isStartedOnPhone = computed(() => props.conversation.startedOn === 'phone');

// Like ChatGPT: what you do with the chat itself first, where it goes after that, delete last and in red.
// A locked chat (under Vergrendelde chats) only has rename, unlock and delete; it is not pinned, moved or dragged.
const isLocked = computed(() => lock.isLocked(props.conversation.id));

// While selecting, the row is a checkbox instead of a link. A locked chat never gets one (as on iOS).
const isSelectable = computed(() => selection.isSelecting.value && !isLocked.value);
const isChosen = computed(() => selection.ids.value.includes(props.conversation.id));

const isInProject = computed(() => Boolean(projects.state.value.chatProjects[props.conversation.id]));

/** When this chat goes with these choices, by the same rules as the server. */
function expiresAt(expiryDays: number | null) {
  return getChatExpiresAt(retention.state.value.retention.chatExpiry, {
    ...props.conversation,
    createdAt: props.conversation.createdAt ?? null,
    expiryDays,
    isLocked: isLocked.value,
    isInProject: isInProject.value,
  });
}

const expiresText = computed(() => {
  const date = expiresAt(props.conversation.expiryDays ?? null);
  return date ? getExpiresText(date, props.now) : null;
});

async function applyExpiry(expiryDays: number | null) {
  const { isFailed } = await chats.setExpiry(props.conversation.id, expiryDays);
  if (isFailed) projects.showNotice(RETENTION_EXPIRY_FAILED, true);
}

/** A time that can delete this chat sooner than before is asked first. */
function chooseExpiry(expiryDays: number | null, close: () => void) {
  close();
  if (expiryDays === (props.conversation.expiryDays ?? null)) return;
  const before = expiresAt(props.conversation.expiryDays ?? null);
  const after = expiresAt(expiryDays);
  if (after && (!before || after < before)) {
    pendingExpiry.value = { expiryDays, date: after };
    expiryConfirmRef.value?.open();
  } else {
    applyExpiry(expiryDays);
  }
}

function confirmExpiry() {
  const pending = pendingExpiry.value;
  pendingExpiry.value = null;
  if (pending) applyExpiry(pending.expiryDays);
}

onMounted(() => {
  if (retention.state.value.status === 'idle') retention.load();
});

const menuItems = computed<RowMenuItem[]>(() => {
  if (isLocked.value) {
    return [
      { id: 'rename', label: AYLA_RENAME },
      { id: 'unlock', label: AYLA_UNLOCK_MENU },
      { id: 'remove', label: AYLA_DELETE, isDanger: true },
    ];
  }
  const items: RowMenuItem[] = [{ id: 'rename', label: AYLA_RENAME }];
  if (props.canPin) {
    items.push({ id: 'pin', label: props.conversation.pinnedAt ? AYLA_UNPIN : AYLA_PIN });
  }
  if (projects.state.value.status === 'ready') items.push({ id: 'move', label: AYLA_MOVE_TO_PROJECT, hasSubmenu: true });
  if (lock.isAvailable.value) items.push({ id: 'lock', label: AYLA_LOCK_MENU });
  if (chats.state.value.canArchive) items.push({ id: 'archive', label: AYLA_ARCHIVE_MENU });
  // In a project a chat never expires, so there is nothing to choose (as on iOS).
  if (chats.state.value.canExpire && retention.state.value.status === 'ready' && !isInProject.value) {
    items.push({ id: 'expiry', label: RETENTION_EXPIRY, hasSubmenu: true });
  }
  items.push({ id: 'select', label: AYLA_SELECT });
  items.push({ id: 'remove', label: AYLA_DELETE, isDanger: true });
  return items;
});

async function startRenaming() {
  newTitle.value = props.conversation.title;
  isRenaming.value = true;
  await nextTick();
  renameInputRef.value?.select();
}

// Dragging the chat onto a project in the list above puts it in that project.
function startDrag(event: DragEvent) {
  if (!event.dataTransfer) return;
  event.dataTransfer.setData(CHAT_DRAG_TYPE, props.conversation.id);
  event.dataTransfer.effectAllowed = 'move';
}

function finishRenaming() {
  if (!isRenaming.value) return;
  isRenaming.value = false;
  const title = newTitle.value.trim();
  if (title && title !== props.conversation.title) emit('rename', title);
}

async function unlock() {
  const { isFailed } = await lock.unlockChat(props.conversation.id);
  // Said under Projecten, where the locked chats are.
  if (isFailed) projects.showNotice(AYLA_UNLOCK_FAILED, true);
}

// The chat leaves the list and is kept under "Gearchiveerd"; the open chat goes back to a new one.
async function archive() {
  const { isFailed } = await chats.setArchived(props.conversation.id, true);
  if (isFailed) projects.showNotice(AYLA_ARCHIVE_FAILED, true);
  else if (props.isActive) await navigateTo(newChatPath(route));
}

const checkboxRef = useTemplateRef<HTMLInputElement>('checkbox');

/** The menu button is gone once the row is a checkbox, so the focus goes to that checkbox. */
async function startSelecting() {
  selection.start(props.conversation.id);
  await nextTick();
  checkboxRef.value?.focus();
}

function handleMenuChoice(id: string) {
  if (id === 'archive') archive();
  if (id === 'pin') emit('togglePin');
  if (id === 'rename') startRenaming();
  if (id === 'lock') emit('lock');
  if (id === 'unlock') unlock();
  if (id === 'select') startSelecting();
  if (id === 'remove') emit('remove');
}
</script>

<template>
  <li
    class="group relative -mx-2 flex items-center rounded-md hover:bg-surface"
    :class="{ 'bg-tint': isSelectable ? isChosen : isActive }"
    :draggable="!isRenaming && !isLocked && !isSelectable"
    @dragstart="startDrag"
  >
    <label
      v-if="isSelectable"
      class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 has-focus-visible:outline-2 has-focus-visible:outline-brand"
    >
      <input
        ref="checkbox"
        type="checkbox"
        :checked="isChosen"
        :aria-label="AYLA_SELECT_CHAT(conversation.title)"
        class="peer sr-only"
        @change="selection.toggle(conversation.id)"
      />
      <span
        :class="isChosen ? 'border-brand bg-brand text-white' : 'border-step-todo bg-white text-transparent'"
        class="flex size-4.5 shrink-0 items-center justify-center rounded-[0.3125rem] border-[1.5px]"
        aria-hidden="true"
      >
        <PaveAssetIcon name="IconCheck" class="size-3" />
      </span>
      <span translate="no" class="min-w-0 flex-1 truncate text-sm font-medium text-heading" :title="conversation.title">{{ conversation.title }}</span>
    </label>
    <form v-else-if="isRenaming" class="flex-1 p-1" @submit.prevent="finishRenaming">
      <label :for="`rename-${conversation.id}`" class="sr-only">{{ AYLA_RENAME }}</label>
      <input
        :id="`rename-${conversation.id}`"
        ref="renameInput"
        v-model="newTitle"
        type="text"
        :maxlength="AYLA_MAX_TITLE_LENGTH"
        class="w-full rounded-md border border-brand bg-white px-2 py-1.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand"
        @blur="finishRenaming"
        @keydown.esc="isRenaming = false"
      />
    </form>
    <template v-else>
      <NuxtLink
        :to="link"
        :aria-current="isActive ? 'page' : undefined"
        :title="conversation.title"
        class="flex min-w-0 flex-1 flex-col rounded-md px-2 py-1 max-md:pr-18 focus-visible:outline-2 focus-visible:outline-brand"
        @click="emit('open')"
        @dblclick.prevent="startRenaming"
      >
        <span class="flex items-center gap-3">
          <PaveAssetIcon v-if="showIcon" name="IconChat" class="size-4 text-brand" />
          <span translate="no" class="min-w-0 flex-1 truncate text-sm font-medium text-heading">{{ conversation.title }}</span>
        </span>
        <span v-if="isStartedOnPhone" class="flex items-center gap-1 text-xs text-subtle">
          <PaveAssetIcon name="IconDevicePhoneMobile" class="size-3" />
          {{ AYLA_STARTED_ON_PHONE }}
        </span>
      </NuxtLink>
      <!-- On top of the end of the row, so showing it on hover never moves the title. -->
      <div
        :class="isActive ? 'from-tint' : 'from-surface'"
        class="absolute inset-y-0 right-0 flex items-center rounded-r-md bg-linear-to-l from-70% to-transparent pl-5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
      >
        <!-- Pin or unpin in one click, like ChatGPT. -->
        <button
          v-if="canPin && !isLocked"
          type="button"
          :aria-pressed="Boolean(conversation.pinnedAt)"
          :title="conversation.pinnedAt ? AYLA_UNPIN : AYLA_PIN"
          class="flex size-7 items-center justify-center rounded-lg text-brand hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          @click="emit('togglePin')"
        >
          <PaveAssetIcon :name="conversation.pinnedAt ? 'IconBookmarkSlashSolid' : 'IconBookmarkSolid'" class="size-3.5" />
          <span class="sr-only">{{ conversation.pinnedAt ? AYLA_UNPIN : AYLA_PIN }}: {{ conversation.title }}</span>
        </button>
        <AylaRowMenu
          :items="menuItems"
          :label="`${AYLA_MORE_OPTIONS}: ${conversation.title}`"
          floats
          @select="handleMenuChoice"
        >
          <template #submenu="{ itemId, close }">
            <AylaMoveProjectPanel v-if="itemId === 'move'" :conversation="conversation" @done="close" />
            <AylaExpiryPanel
              v-else-if="itemId === 'expiry'"
              :expiry-days="conversation.expiryDays ?? null"
              :expires-text="expiresText"
              @choose="chooseExpiry($event, close)"
            />
          </template>
        </AylaRowMenu>
      </div>
    </template>
    <LayoutConfirmSheet
      ref="expiryConfirm"
      :title="RETENTION_CONFIRM_TITLE"
      :message="pendingExpiry ? getChatExpiresMessage(conversation.title, pendingExpiry.date, now) : undefined"
      :confirm-label="RETENTION_CONFIRM_BUTTON"
      @confirm="confirmExpiry"
    />
  </li>
</template>
