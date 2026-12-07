<script setup lang="ts">
import type { VaultFolder } from '~/types/vault';

// "Bestaand bewijs" (iOS VaultFolderItemPicker): evidence you already have, put into the open folder. Only what is not in
// that folder yet shows; it also stays in the folders it was in.
const props = defineProps<{ folder: VaultFolder | null }>();
const emit = defineEmits<{ close: []; added: [announcement: string] }>();

const vault = useVault();
const selected = ref<Set<string>>(new Set());
const isAdding = ref(false);

const isOpen = computed({
  get: () => props.folder !== null,
  set: (open) => {
    if (!open) emit('close');
  },
});
const items = computed(() => {
  const folderId = props.folder?.id;
  return folderId ? vault.state.value.items.filter((item) => !item.folderIds.includes(folderId)) : [];
});

watch(
  () => props.folder,
  () => {
    selected.value = new Set();
  },
);

function toggle(id: string) {
  const next = new Set(selected.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected.value = next;
}

async function add() {
  const folder = props.folder;
  if (!folder) return;
  isAdding.value = true;
  const chosen = items.value.filter((item) => selected.value.has(item.id));
  for (const item of chosen) await vault.moveToFolder(item, folder.id, null);
  isAdding.value = false;
  const first = chosen[0];
  emit('added', chosen.length === 1 && first ? VAULT_MOVED_INTO(first.title, folder.name) : VAULT_ITEMS_MOVED_INTO(chosen.length, folder.name));
  emit('close');
}
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="VAULT_ADD_EXISTING" width="narrow">
    <ul class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
      <li v-for="item in items" :key="item.id">
        <label class="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface has-focus-visible:bg-surface">
          <input type="checkbox" :checked="selected.has(item.id)" class="size-4 accent-brand" @change="toggle(item.id)" />
          <span class="flex min-w-0 flex-col">
            <span translate="no" class="truncate text-sm font-medium text-heading">{{ item.title }}</span>
            <span class="text-xs text-subtle">{{ VAULT_CATEGORY_TITLES[item.category] }}</span>
          </span>
        </label>
      </li>
    </ul>
    <template #footer>
      <button
        type="button"
        :disabled="!selected.size || isAdding"
        class="min-h-11 w-full rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
        @click="add"
      >
        {{ VAULT_ADD_EXISTING_CONFIRM(selected.size) }}
      </button>
    </template>
  </VaultSheet>
</template>
