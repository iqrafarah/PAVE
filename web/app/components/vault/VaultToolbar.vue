<script setup lang="ts">
import type { VaultFilter, VaultOrder, VaultOrigin, VaultStatus } from '~/types/vault';

// The bar above the vault items (Figma 1209:55066): Alle, Status, Bron and Volgorde on the left; grid or list, search and
// "Toevoegen" on the right. "Toevoegen" opens "Item toevoegen" and "Map aanmaken", like the plus menu on iOS. In an open
// folder it asks "Bestaand bewijs" or "Nieuw bewijs" for that folder; when there is no evidence outside the folder, it
// adds new evidence straight away, as the plus in a folder on iOS.
const filter = defineModel<VaultFilter>('filter', { required: true });
const isGrid = defineModel<boolean>('isGrid', { required: true });
const isSearching = defineModel<boolean>('isSearching', { required: true });

const props = defineProps<{
  // The folder you are in, or null in the whole vault.
  folderName?: string | null;
  // There is evidence outside that folder, which you could put in it.
  hasExisting?: boolean;
}>();

const emit = defineEmits<{
  newFolder: [];
  add: [];
  addExisting: [];
}>();

const ADD_OPTIONS = [
  { id: 'item', label: VAULT_ADD_ITEM, icon: '/images/icons/IconDocumentPlusSolid.svg' },
  { id: 'folder', label: VAULT_FOLDER_CREATE, icon: '/images/icons/IconFolderPlusSolid.svg' },
];

const FOLDER_ADD_OPTIONS = [
  { id: 'existing', label: VAULT_ADD_EXISTING, icon: '/images/icons/IconDocumentDuplicate.svg' },
  { id: 'new', label: VAULT_ADD_NEW, icon: '/images/icons/IconDocumentPlusSolid.svg' },
];

function chooseAdd(id: string) {
  if (id === 'folder') emit('newFolder');
  else if (id === 'existing') emit('addExisting');
  else emit('add');
}

const statusOptions = computed(() =>
  VAULT_STATUSES.map((status) => ({ id: status, label: VAULT_STATUS_TITLES[status], isChecked: filter.value.status === status })),
);
const originOptions = computed(() =>
  VAULT_ORIGINS.map((origin) => ({ id: origin, label: VAULT_ORIGIN_TITLES[origin], isChecked: filter.value.origin === origin })),
);
const orderOptions = computed(() =>
  (['newest', 'oldest', 'custom'] as VaultOrder[]).map((order) => ({ id: order, label: VAULT_ORDER_TITLES[order], isChecked: filter.value.order === order })),
);

function selectStatus(id: string) {
  filter.value.status = filter.value.status === id ? null : (id as VaultStatus);
}

function selectOrigin(id: string) {
  filter.value.origin = filter.value.origin === id ? null : (id as VaultOrigin);
}

/** "Alle" clears Status and Bron, not the folder you are in or the order (iOS VaultFilter.narrowsDown). */
function clearFilters() {
  filter.value.status = null;
  filter.value.origin = null;
}

// Figma: "Alle" is a chip, Status, Bron and Volgorde are plain words until one of them filters.
const tab = 'flex h-9 items-center rounded-lg text-[0.9375rem] font-medium text-heading focus-visible:outline-2 focus-visible:outline-brand';
const allOn = `${tab} bg-tint px-3.25`;
const allOff = `${tab} px-3.25 hover:bg-surface`;
const tabOn = `${tab} bg-tint px-2`;
const tabOff = `${tab} px-2 hover:bg-surface`;

const iconButton =
  'flex size-9 shrink-0 items-center justify-center rounded-field border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const offButton = 'border-toolbar-line bg-surface text-heading hover:bg-tint';
const onButton = 'border-transparent bg-brand text-white';
const addButton =
  'flex h-9 items-center gap-2 rounded-lg bg-brand pl-2.75 pr-3.25 text-[0.9375rem] font-medium text-surface hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
    <div data-page-onboarding="vault-filters" class="flex flex-wrap items-center gap-x-1.5 gap-y-1">
      <button type="button" :aria-pressed="!narrowsDown(filter)" :class="narrowsDown(filter) ? allOff : allOn" @click="clearFilters">
        {{ VAULT_FILTER_ALL }}
      </button>
      <VaultMenu
        class="ml-1.5"
        :label="VAULT_FILTER_STATUS"
        :options="statusOptions"
        :toggle-class="filter.status ? tabOn : tabOff"
        :summary="filter.status ? VAULT_STATUS_TITLES[filter.status] : undefined"
        @select="selectStatus"
      />
      <VaultMenu
        :label="VAULT_FILTER_SOURCE"
        :options="originOptions"
        :toggle-class="filter.origin ? tabOn : tabOff"
        :summary="filter.origin ? VAULT_ORIGIN_TITLES[filter.origin] : undefined"
        @select="selectOrigin"
      />
      <VaultMenu
        :label="VAULT_FILTER_ORDER"
        :options="orderOptions"
        :toggle-class="tabOff"
        :summary="VAULT_ORDER_TITLES[filter.order]"
        @select="filter.order = $event as VaultOrder"
      />
    </div>

    <div class="flex flex-wrap items-center gap-2.5">
      <div class="flex gap-2.5" role="group" :aria-label="VAULT_VIEW">
        <button
          type="button"
          :aria-pressed="isGrid"
          :aria-label="VAULT_SHOW_GRID"
          :title="VAULT_SHOW_GRID"
          :class="[iconButton, isGrid ? onButton : offButton]"
          @click="isGrid = true"
        >
          <PaveAssetIcon name="IconSquares2x2Solid" class="size-5" />
        </button>
        <button
          type="button"
          :aria-pressed="!isGrid"
          :aria-label="VAULT_SHOW_LIST"
          :title="VAULT_SHOW_LIST"
          :class="[iconButton, isGrid ? offButton : onButton]"
          @click="isGrid = false"
        >
          <PaveAssetIcon name="IconListBulletSolid" class="size-5" />
        </button>
      </div>
      <button
        type="button"
        :aria-pressed="isSearching"
        :aria-label="isSearching ? VAULT_SEARCH_CLOSE : VAULT_SEARCH"
        :title="isSearching ? VAULT_SEARCH_CLOSE : VAULT_SEARCH"
        :class="[iconButton, isSearching ? onButton : offButton]"
        @click="isSearching = !isSearching"
      >
        <PaveAssetIcon :name="isSearching ? 'IconXMark' : 'IconSearch'" class="size-5" />
      </button>
      <VaultMenu
        v-if="props.folderName && props.hasExisting"
        :label="VAULT_ADD_TO_FOLDER_LABEL(props.folderName)"
        data-page-onboarding="vault-add"
        :options="FOLDER_ADD_OPTIONS"
        align="right"
        :toggle-class="addButton"
        @select="chooseAdd"
      >
        <template #label>
          <PaveAssetIcon name="IconPlus" class="size-3.25" />
          {{ VAULT_ADD_BUTTON }}
        </template>
      </VaultMenu>
      <button
        v-else-if="props.folderName"
        type="button"
        data-page-onboarding="vault-add"
        :aria-label="VAULT_ADD_TO_FOLDER_LABEL(props.folderName)"
        :class="addButton"
        @click="emit('add')"
      >
        <PaveAssetIcon name="IconPlus" class="size-3.25" />
        {{ VAULT_ADD_BUTTON }}
      </button>
      <VaultMenu
        v-else
        :label="VAULT_ADD_BUTTON"
        data-page-onboarding="vault-add"
        :options="ADD_OPTIONS"
        align="right"
        :toggle-class="addButton"
        @select="chooseAdd"
      >
        <template #label>
          <PaveAssetIcon name="IconPlus" class="size-3.25" />
          {{ VAULT_ADD_BUTTON }}
        </template>
      </VaultMenu>
    </div>
  </div>
</template>
