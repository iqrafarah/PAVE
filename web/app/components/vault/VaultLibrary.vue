<script setup lang="ts">
import type { RowMenuItem } from '~/types/ayla';
import type { VaultFilter, VaultFolder, VaultItem, VaultShelf, VaultShelfEntry } from '~/types/vault';

// Your vault (iOS VaultScreen, Figma 1209:55066 and 1209:53998): a row of folders on top that you can drag sideways,
// then everything in it as tiles or a list. The whole page scrolls as one, folders and filter bar included. A folder works as a filter: picking it keeps you on this page and shows
// only its evidence below (?map= in the address, replaced and not pushed); picking it again shows everything. Every folder, the four example folders too, can be changed or removed. It reads and writes your own
// Supabase rows; adding goes through "Kluis aanvullen".
const vault = useVault();
const route = useRoute();
const router = useRouter();
const vaultAdd = useVaultAdd();
const personal = usePersonalisation();

const PAGE_SIZE = 9;
// The row on top shows this many folders (pinned ones first); "Alle mappen" shows every one in a grid.
const ROW_FOLDERS = 5;
// Moved further than this, a press on the folder row is a drag and not a click on a folder.
const DRAG_DISTANCE = 6;
const primaryButton =
  'min-h-10 min-w-50 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const filter = ref<VaultFilter>(createFilter());
// Opens the way "Weergave kluis" in Settings says; switching here only lasts for this visit.
const isGrid = ref(personal.state.value.isVaultGrid);
const isSearching = ref(false);
const shelfRowRef = useTemplateRef<HTMLUListElement>('shelfRow');
const drag = ref<{ x: number; scrollLeft: number; isDragging: boolean } | null>(null);
const shownCount = ref(PAGE_SIZE);
const openedId = ref<string | null>(null);
const editedId = ref<string | null>(null);
const confirmedId = ref<string | null>(null);
// The folder row has more to the left or right: its edge fades there, so a folder never looks cut off.
const shelfFade = ref({ left: false, right: false });
const folderSheet = ref<VaultFolder | 'new' | null>(null);
// The screen "Alle mappen" is ?map=alle in the address, as an open folder is ?map=<id>.
const ALL_FOLDERS = 'alle';
const isAllFolders = computed(() => route.query.map === ALL_FOLDERS);
const deletedFolder = ref<VaultFolder | null>(null);
const deletedItem = ref<VaultItem | null>(null);
const deleteFolderRef = useTemplateRef<{ open: () => void }>('confirmDeleteFolder');
const deleteItemRef = useTemplateRef<{ open: () => void }>('confirmDeleteItem');
const searchRef = useTemplateRef<{ focus: () => void }>('search');

const state = computed(() => vault.state.value);
// What is open here, for Ayla's chat on this page: "dit" and "deze map" are about it.
const aylaOnScreen = useAylaOnScreen();
watch(openedId, (itemId) => aylaOnScreen.show({ itemId }), { immediate: true });
watch(
  () => (typeof route.query.map === 'string' && route.query.map !== ALL_FOLDERS ? route.query.map : null),
  (folderId) => aylaOnScreen.show({ folderId }),
  { immediate: true },
);
onBeforeUnmount(() => aylaOnScreen.show({ itemId: null, folderId: null }));
const visibleItems = computed(() => applyFilter(state.value.items, filter.value));
const shownItems = computed(() => visibleItems.value.slice(0, shownCount.value));

// Dragging with the mouse (iOS VaultDrag): folders and cards change places live while you hold them; a card let go on a
// folder goes into it. What you moved stays where it was moved to, and moving cards puts the vault in "Eigen volgorde".
const dragged = ref<{ kind: 'folder' | 'item'; id: string } | null>(null);
const liveFolders = ref<string[] | null>(null);
const liveItems = ref<string[] | null>(null);
const dropFolderId = ref<string | null>(null);
const announcement = ref('');
let droppedOnFolder = false;
const shelves = computed(() => {
  const order = liveFolders.value;
  if (!order) return vault.shelves.value;
  return order.flatMap((id) => vault.shelves.value.filter((entry) => entry.folder.id === id));
});
// A folder picked in "Alle mappen" that is not among the first ones still shows in the row, so you see it is on.
const rowShelves = computed(() => {
  const row = shelves.value.slice(0, ROW_FOLDERS);
  const selectedId = selectedFolderId.value;
  if (!selectedId || row.some((entry) => entry.folder.id === selectedId)) return row;
  return [...row, ...shelves.value.filter((entry) => entry.folder.id === selectedId)];
});
const cards = computed(() => {
  const order = liveItems.value;
  if (!order) return shownItems.value;
  return order.flatMap((id) => shownItems.value.filter((item) => item.id === id));
});

/** Like the menu of a chat: Vastzetten or Losmaken, then the rest. */
function folderActions(folder: VaultFolder): RowMenuItem[] {
  return [
    { id: 'pin', label: folder.pinnedAt ? VAULT_FOLDER_UNPIN : VAULT_FOLDER_PIN },
    { id: 'edit', label: VAULT_FOLDER_EDIT },
    { id: 'delete', label: VAULT_FOLDER_DELETE, isDanger: true },
  ];
}

const shelfFolder = computed(() => (filter.value.shelf.kind === 'folder' ? vault.folder(filter.value.shelf.id) : null));
const selectedFolderId = computed(() => shelfFolder.value?.id ?? null);

type EmptyKind = 'vault' | 'noResults' | 'folder';
const emptyKind = computed<EmptyKind | null>(() => {
  if (visibleItems.value.length) return null;
  if (!state.value.items.length) return 'vault';
  if (filter.value.searchText.trim() || narrowsDown(filter.value)) return 'noResults';
  return 'folder';
});

/** The folder in the address: the id of one of your folders. */
function shelfFromRoute(): VaultShelf {
  const map = typeof route.query.map === 'string' ? route.query.map : '';
  return map && vault.folder(map) ? { kind: 'folder', id: map } : { kind: 'all' };
}

function selectFolder(folderId: string) {
  router.replace({ query: { ...route.query, map: folderId } });
}

/** A folder in the row filters the evidence; picking the one that is on shows everything again. */
function toggleFolder(folderId: string) {
  if (selectedFolderId.value === folderId) clearFolder();
  else selectFolder(folderId);
}

function openAllFolders() {
  router.push({ query: { ...route.query, map: ALL_FOLDERS } });
}

function clearFolder() {
  const { map: _, ...query } = route.query;
  router.replace({ query });
}

/** "Alle mappen" is a screen of its own, so its back button and a folder picked there go back to the vault. */
function closeAllFolders() {
  const { map: _, ...query } = route.query;
  router.push({ query });
}

function pickFromAllFolders(folderId: string) {
  router.push({ query: { ...route.query, map: folderId } });
}

// "Bestaand bewijs": the folder the list of evidence you already have is open for.
const existingFolder = ref<VaultFolder | null>(null);
// In a folder, "Toevoegen" first asks "Bestaand bewijs" or "Nieuw bewijs"; only when there is evidence outside it.
const hasEvidenceOutsideFolder = computed(() => {
  const folderId = shelfFolder.value?.id;
  return !!folderId && state.value.items.some((item) => !item.folderIds.includes(folderId));
});

/** New evidence goes in the folder you look at, and in the folder of its kind (as on iOS). */
function add() {
  vaultAdd.open({ folderId: shelfFolder.value?.id ?? null });
}

function clearFilters() {
  filter.value = createFilter();
}

async function handleFolderAction(folder: VaultFolder, action: string) {
  if (action === 'pin') {
    const isPinned = !folder.pinnedAt;
    if (await vault.setFolderPinned(folder.id, isPinned)) {
      announcement.value = (isPinned ? VAULT_FOLDER_PINNED_ANNOUNCEMENT : VAULT_FOLDER_UNPINNED_ANNOUNCEMENT)(folder.name);
    }
    return;
  }
  if (action === 'edit') {
    folderSheet.value = folder;
    return;
  }
  deletedFolder.value = folder;
  deleteFolderRef.value?.open();
}

/** The items in the folder stay in the vault. */
async function deleteFolder() {
  const folder = deletedFolder.value;
  if (!folder) return;
  if (selectedFolderId.value === folder.id) clearFolder();
  await vault.deleteFolder(folder.id);
}

function folderCreated(folder: VaultFolder) {
  folderSheet.value = null;
  if (isAllFolders.value) pickFromAllFolders(folder.id);
  else selectFolder(folder.id);
}

// The folder row scrolls sideways by dragging it with the mouse, like swiping on a phone (touch already scrolls).
function startDrag(event: PointerEvent) {
  // A folder itself is dragged to another place (below); the empty parts of the row scroll it.
  if (event.pointerType !== 'mouse' || event.button !== 0 || !shelfRowRef.value || (event.target as Element).closest('[draggable="true"]')) return;
  drag.value = { x: event.clientX, scrollLeft: shelfRowRef.value.scrollLeft, isDragging: false };
}

function moveDrag(event: PointerEvent) {
  if (!drag.value || !shelfRowRef.value) return;
  const distance = event.clientX - drag.value.x;
  if (!drag.value.isDragging && Math.abs(distance) < DRAG_DISTANCE) return;
  if (!drag.value.isDragging) shelfRowRef.value.setPointerCapture(event.pointerId);
  drag.value.isDragging = true;
  shelfRowRef.value.scrollLeft = drag.value.scrollLeft - distance;
}

function endDrag() {
  // The click that ends a drag must not open the folder under the mouse; it is stopped in stopClickAfterDrag.
  if (!drag.value?.isDragging) drag.value = null;
  else setTimeout(() => (drag.value = null));
}

function stopClickAfterDrag(event: MouseEvent) {
  if (!drag.value?.isDragging) return;
  event.preventDefault();
  event.stopPropagation();
}

function moveWithin(order: string[], id: string, targetId: string) {
  const from = order.indexOf(id);
  const to = order.indexOf(targetId);
  if (from === -1 || to === -1 || from === to) return order;
  const next = [...order];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

function startDragging(kind: 'folder' | 'item', id: string, event: DragEvent) {
  dragged.value = { kind, id };
  droppedOnFolder = false;
  if (kind === 'folder') liveFolders.value = vault.shelves.value.map((entry) => entry.folder.id);
  else liveItems.value = shownItems.value.map((item) => item.id);
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  }
}

/** Over another folder or card: the dragged one takes its place straight away. */
function dragOverSibling(kind: 'folder' | 'item', targetId: string, event: DragEvent) {
  if (dragged.value?.kind !== kind) return;
  event.preventDefault();
  const list = kind === 'folder' ? liveFolders : liveItems;
  if (list.value) list.value = moveWithin(list.value, dragged.value.id, targetId);
}

/** Over a folder with a card: it will go into the folder. */
function dragOverFolder(folderId: string, event: DragEvent) {
  if (dragged.value?.kind === 'item') {
    event.preventDefault();
    dropFolderId.value = folderId;
  } else dragOverSibling('folder', folderId, event);
}

async function dropOnFolder(folder: VaultFolder, event: DragEvent) {
  const current = dragged.value;
  if (current?.kind !== 'item') return;
  event.preventDefault();
  droppedOnFolder = true;
  const item = state.value.items.find((candidate) => candidate.id === current.id);
  const from = filter.value.shelf.kind === 'folder' ? filter.value.shelf.id : null;
  if (item && (await vault.moveToFolder(item, folder.id, from))) announcement.value = VAULT_MOVED_INTO(item.title, folder.name);
}

/** The mouse is let go: what was dragged stays where it was moved to, wherever it was let go. */
async function endDragging() {
  const ended = dragged.value;
  const folders = liveFolders.value;
  const items = liveItems.value;
  dragged.value = null;
  dropFolderId.value = null;
  if (ended?.kind === 'folder' && folders) await vault.setFolderOrder(folders);
  else if (ended?.kind === 'item' && items && !droppedOnFolder) {
    const before = shownItems.value.map((item) => item.id);
    if (items.join() !== before.join()) {
      await vault.setItemOrder(items);
      filter.value.order = 'custom';
    }
  }
  liveFolders.value = null;
  liveItems.value = null;
}

/** A folder held near the edge of the row scrolls it, so it can be dragged to the far end. */
function scrollShelfWhileDragging(event: DragEvent) {
  const row = shelfRowRef.value;
  if (!row || !dragged.value) return;
  const { left, right } = row.getBoundingClientRect();
  if (event.clientX < left + 48) row.scrollLeft -= 14;
  else if (event.clientX > right - 48) row.scrollLeft += 14;
}

/** The keyboard way to move a folder (VoiceOver's "Naar voren" and "Naar achteren" on iOS). */
async function nudgeFolder(entry: VaultShelfEntry, step: -1 | 1) {
  const order = vault.shelves.value.map((candidate) => candidate.folder.id);
  const target = order[order.indexOf(entry.folder.id) + step];
  if (!target) return;
  await vault.setFolderOrder(moveWithin(order, entry.folder.id, target));
  await nextTick();
  (document.getElementById(`vault-folder-${entry.folder.id}`)?.querySelector('button') as HTMLElement | null)?.focus();
}

function updateShelfFade() {
  const row = shelfRowRef.value;
  if (!row) return;
  shelfFade.value = { left: row.scrollLeft > 1, right: row.scrollLeft + row.clientWidth < row.scrollWidth - 1 };
}

const shelfMask = computed(() => {
  const { left, right } = shelfFade.value;
  if (!left && !right) return undefined;
  const mask = `linear-gradient(to right, ${left ? 'transparent, black 2.5rem' : 'black, black'}, ${right ? 'black calc(100% - 2.5rem), transparent' : 'black'})`;
  return { maskImage: mask, WebkitMaskImage: mask };
});

function handleItemAction(item: VaultItem, action: 'edit' | 'confirm' | 'archive' | 'delete') {
  if (action === 'edit') editedId.value = item.id;
  // Out of the vault, into Instellingen › Archief (as on iOS).
  else if (action === 'archive') vault.setArchived(item, true);
  else if (action === 'confirm') confirmedId.value = item.id;
  else {
    deletedItem.value = item;
    deleteItemRef.value?.open();
  }
}

async function deleteItem() {
  if (deletedItem.value) await vault.remove(deletedItem.value);
  deletedItem.value = null;
}

function editFromDetails(itemId: string) {
  openedId.value = null;
  editedId.value = itemId;
}

function confirmFromDetails(itemId: string) {
  openedId.value = null;
  confirmedId.value = itemId;
}

// The folders that fit depend on the width of the window and on how many there are.
watch(
  () => [vault.shelves.value.length, filter.value.shelf.kind, state.value.status],
  async () => {
    await nextTick();
    updateShelfFade();
  },
);


// The address says which folder is open; the folders you made are only known once the vault has loaded.
watch(
  () => [route.query.map, state.value.status, state.value.folders],
  () => {
    const shelf = shelfFromRoute();
    if (JSON.stringify(filter.value.shelf) !== JSON.stringify(shelf)) filter.value.shelf = shelf;
  },
  { immediate: true },
);

// A new filter starts at the top of the list again.
watch(
  () => [filter.value.shelf, filter.value.status, filter.value.origin, filter.value.order, filter.value.searchText],
  () => (shownCount.value = PAGE_SIZE),
  { deep: true },
);

watch(isSearching, async (searching) => {
  if (!searching) {
    filter.value.searchText = '';
    return;
  }
  await nextTick();
  searchRef.value?.focus();
});

// The default can still arrive after the vault opened, for instance from the account.
watch(
  () => personal.state.value.isVaultGrid,
  (isVaultGrid) => (isGrid.value = isVaultGrid),
);

// Opened from the search (/kluis?item=<id>): that piece of evidence opens, and the address is clean again.
watch(
  () => [route.query.item, state.value.status] as const,
  ([id, status]) => {
    if (typeof id !== 'string' || status !== 'ready') return;
    const { item: _, ...query } = route.query;
    router.replace({ query });
    if (state.value.items.some((item) => item.id === id)) openedId.value = id;
  },
  { immediate: true },
);

onMounted(() => {
  personal.load();
  isGrid.value = personal.state.value.isVaultGrid;
  vault.load();
  window.addEventListener('resize', updateShelfFade);
});

onBeforeUnmount(() => window.removeEventListener('resize', updateShelfFade));
</script>

<template>
  <div
    class="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable_both-edges] overflow-x-hidden px-4 pb-[max(10rem,var(--ayla-float-height,10rem))] sm:px-13.25"
  >
    <!-- The page title scrolls away with the vault (it has the same side padding as this scroller). -->
    <div class="-mx-4 shrink-0 sm:-mx-13.25">
      <slot name="header" />
    </div>

    <!-- As wide as the window allows up to 60rem, in the middle: with the sidebar closed the folders and cards do not stretch across the whole screen.
    At least as tall as the window (plus the 1rem above the folders), so a folder with only a few pieces of evidence still
    scrolls far enough for the title to go and the folders and filters to stick at the top. -->
    <div class="mx-auto flex min-h-[calc(100%+1rem)] w-full max-w-240 shrink-0 flex-col">
      <h2 class="sr-only">{{ VAULT_TITLE }}</h2>

      <!-- Loading: grey shapes where the folders and cards will appear. -->
      <div v-if="state.status === 'loading'" class="flex animate-pulse flex-col gap-6 pt-8 motion-reduce:animate-none" role="status">
        <span class="sr-only">{{ VAULT_LOADING }}</span>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-hidden="true">
          <span v-for="index in 4" :key="index" class="h-27.5 rounded-2xl bg-tile" />
        </div>
        <span class="h-9 w-72 rounded-lg bg-tile" aria-hidden="true" />
        <div class="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4" aria-hidden="true">
          <span v-for="index in 3" :key="index" class="h-56 rounded-2xl bg-tile" />
        </div>
      </div>

      <div v-else-if="state.status === 'failed'" class="flex flex-col items-center gap-5 pb-16 pt-24">
        <LayoutEmptyState icon="IconExclamationCircleSolid" :title="VAULT_LOAD_FAILED_TITLE" :message="state.loadError ?? VAULT_ERROR_GENERIC" />
        <button
          type="button"
          class="min-h-10 rounded-field border border-brand px-4 text-base font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
          @click="vault.retry()"
        >
          {{ VAULT_RETRY }}
        </button>
      </div>

      <template v-else>
        <!-- The folders and the filter bar: scrolling down, they move up and then stay at the top while the evidence
        scrolls on underneath, with a short fade below them. -->
        <div
          v-if="!isAllFolders"
          class="sticky top-0 z-5 -mx-2 mt-4 flex flex-col bg-canvas px-2 pb-3 pt-4 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-canvas after:to-transparent"
        >
        <!-- Folders: standard ones first, then your own. Drag the row (or scroll it) to see the rest. -->
        <section class="flex flex-col gap-1" :aria-label="VAULT_FOLDERS">
          <div v-if="shelves.length" class="mb-1 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-heading">{{ VAULT_FOLDERS }}</h3>
            <button
              type="button"
              class="-mr-2 rounded-lg px-2 py-1 text-sm font-medium text-brand hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
              @click="openAllFolders"
            >
              {{ VAULT_ALL_FOLDERS(shelves.length) }}
            </button>
          </div>
          <ul
            ref="shelfRow"
            :class="drag?.isDragging ? 'cursor-grabbing select-none' : shelfFade.left || shelfFade.right ? 'cursor-grab' : ''"
            :style="shelfMask"
            class="-mx-2 -my-2 flex gap-3 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            @scroll.passive="updateShelfFade"
            @pointerdown="startDrag"
            @pointermove="moveDrag"
            @pointerup="endDrag"
            @pointercancel="endDrag"
            @click.capture="stopClickAfterDrag"
            @dragover="scrollShelfWhileDragging"
          >
            <!-- At least 9.5rem wide (six fit on a laptop); with room to spare the folders share the whole row, so it ends where the cards end. -->
            <li
              v-for="entry in rowShelves"
              :id="`vault-folder-${entry.folder.id}`"
              :key="entry.folder.id"
              draggable="true"
              :class="[
                dragged?.kind === 'folder' && dragged.id === entry.folder.id ? 'opacity-40' : '',
                dropFolderId === entry.folder.id ? 'scale-[1.03] rounded-2xl ring-2 ring-brand' : '',
              ]"
              class="min-w-0 max-w-64 flex-[1_0_9.5rem] transition-transform"
              @dragstart="startDragging('folder', entry.folder.id, $event)"
              @dragover="dragOverFolder(entry.folder.id, $event)"
              @dragleave="dropFolderId === entry.folder.id && (dropFolderId = null)"
              @drop="dropOnFolder(entry.folder, $event)"
              @dragend="endDragging"
              @keydown.alt.left.prevent="nudgeFolder(entry, -1)"
              @keydown.alt.right.prevent="nudgeFolder(entry, 1)"
            >
              <VaultFolderTile
                :title="entry.folder.name"
                :icon="entry.iconSrc"
                :color="entry.hex"
                :surface="entry.surface"
                :icon-color="entry.iconColor"
                :is-pinned="Boolean(entry.folder.pinnedAt)"
                :is-selected="selectedFolderId === entry.folder.id"
                :count="entry.count"
                @open="toggleFolder(entry.folder.id)"
              >
                <template #actions>
                  <AylaRowMenu
                    floats
                    :items="folderActions(entry.folder)"
                    :label="VAULT_FOLDER_ACTIONS(entry.folder.name)"
                    @select="handleFolderAction(entry.folder, $event)"
                  />
                </template>
              </VaultFolderTile>
            </li>
          </ul>
        </section>

        <VaultToolbar
          v-model:filter="filter"
          v-model:is-grid="isGrid"
          v-model:is-searching="isSearching"
          :folder-name="shelfFolder?.name ?? null"
          :has-existing="hasEvidenceOutsideFolder"
          class="mt-4"
          @new-folder="folderSheet = 'new'"
          @add="add"
          @add-existing="existingFolder = shelfFolder"
        />

        <LayoutSearchInput
          v-if="isSearching"
          ref="search"
          v-model="filter.searchText"
          :label="VAULT_SEARCH"
          :placeholder="VAULT_SEARCH_PLACEHOLDER"
          class="mt-3"
          @escape="isSearching = false"
        />
        </div>

        <!-- "Alle mappen": back to the whole vault, the title and a new folder. -->
        <div v-else class="flex flex-col items-start gap-3 pt-8">
          <button
            type="button"
            class="-ml-2 flex h-8 items-center gap-2 rounded-lg px-2 text-sm font-medium text-subtle hover:bg-surface hover:text-heading focus-visible:outline-2 focus-visible:outline-brand"
            @click="closeAllFolders"
          >
            <PaveAssetIcon name="IconArrowLeft" class="size-4" />
            {{ VAULT_BACK_TO_VAULT }}
          </button>
          <div class="flex w-full items-center gap-3">
            <div class="flex min-w-0 flex-1 flex-col">
              <h3 class="truncate font-heading text-xl font-semibold text-heading">{{ VAULT_ALL_FOLDERS_TITLE }}</h3>
              <p class="text-xs font-medium text-ink-soft">{{ VAULT_FOLDERS_COUNT(shelves.length) }}</p>
            </div>
            <button type="button" :class="primaryButton" class="!min-w-0" @click="folderSheet = 'new'">{{ VAULT_FOLDER_CREATE }}</button>
          </div>
        </div>

        <p class="sr-only" aria-live="polite">{{ itemCount(visibleItems.length) }}</p>
        <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>

        <VaultFoldersGrid
          v-if="isAllFolders"
          :entries="shelves"
          :actions="folderActions"
          @open="pickFromAllFolders"
          @action="handleFolderAction"
        />

        <template v-else>
        <!-- Nothing to show: what to do next depends on why, as on iOS. -->
        <div v-if="emptyKind" class="flex flex-col items-center gap-5 py-12">
          <template v-if="emptyKind === 'vault'">
            <LayoutEmptyState icon="IconFolderSolid" :title="VAULT_EMPTY_TITLE" :message="VAULT_EMPTY_MESSAGE" />
            <button type="button" :class="primaryButton" @click="add">{{ VAULT_ADD_ITEM }}</button>
          </template>
          <template v-else-if="emptyKind === 'noResults'">
            <LayoutEmptyState icon="IconSearch" :title="VAULT_NO_RESULTS_TITLE" :message="VAULT_NO_RESULTS_MESSAGE" />
            <button type="button" :class="primaryButton" @click="clearFilters">{{ VAULT_FILTER_CLEAR }}</button>
          </template>
          <template v-else-if="shelfFolder">
            <!-- No button of its own: "Toevoegen" above does it, with the choice between new and existing evidence. -->
            <LayoutEmptyState icon="IconFolderSolid" :title="VAULT_FOLDER_EMPTY_TITLE(shelfFolder.name)" :message="VAULT_EMPTY_FOLDER_MESSAGE" />
          </template>
        </div>

        <ul
          v-else
          :class="isGrid ? 'grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4' : 'flex flex-col gap-2.5'"
          class="mt-2"
        >
          <li
            v-for="item in cards"
            :key="item.id"
            draggable="true"
            :class="dragged?.kind === 'item' && dragged.id === item.id ? 'opacity-40' : ''"
            class="flex"
            @dragstart="startDragging('item', item.id, $event)"
            @dragover="dragOverSibling('item', item.id, $event)"
            @dragend="endDragging"
          >
            <VaultItemCard
              :item="item"
              :is-grid="isGrid"
              @open="openedId = item.id"
              @action="handleItemAction(item, $event)"
            />
          </li>
        </ul>

        <button
          v-if="shownItems.length < visibleItems.length"
          type="button"
          class="mx-auto mt-5 flex h-9 items-center gap-2 rounded-lg bg-brand pl-2.25 pr-3 text-sm font-medium text-surface hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="shownCount += PAGE_SIZE"
        >
          {{ VAULT_SHOW_MORE }}
          <PaveAssetIcon name="IconArrowDown" class="size-4" />
        </button>
        </template>
      </template>
    </div>

    <VaultItemDialog :item-id="openedId" @close="openedId = null" @edit="editFromDetails" @request-confirmation="confirmFromDetails" />
    <VaultItemEditDialog :item-id="editedId" @close="editedId = null" />
    <VaultRequestDialog :item-id="confirmedId" @close="confirmedId = null" />
    <VaultFolderDialog :folder="folderSheet" @close="folderSheet = null" @created="folderCreated" />
    <VaultFolderItemsDialog :folder="existingFolder" @close="existingFolder = null" @added="announcement = $event" />
    <LayoutConfirmSheet
      ref="confirmDeleteFolder"
      :title="VAULT_FOLDER_DELETE_TITLE"
      :message="VAULT_FOLDER_DELETE_MESSAGE"
      :confirm-label="VAULT_FOLDER_DELETE"
      @confirm="deleteFolder"
    />
    <LayoutConfirmSheet
      ref="confirmDeleteItem"
      :title="VAULT_DELETE_TITLE"
      :message="VAULT_DELETE_MESSAGE"
      :confirm-label="VAULT_DELETE"
      @confirm="deleteItem"
    />

    <!-- Moving or deleting did not work. -->
    <p
      v-if="state.problem"
      role="alert"
      class="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg"
    >
      {{ state.problem }}
      <button type="button" class="font-semibold underline" @click="vault.state.value.problem = null">{{ VAULT_OK }}</button>
    </p>
  </div>
</template>

