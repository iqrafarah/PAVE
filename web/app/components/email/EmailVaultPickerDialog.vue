<script setup lang="ts">
import type { VaultItem } from '~/types/vault';

// "Uit kluis halen" (iOS EmailVaultPicker): evidence from your vault as attachments. Choosing an item adds its documents.
const isOpen = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ add: [files: File[]] }>();

const vault = useVault();
const selected = ref<Set<string>>(new Set());
const isAdding = ref(false);
const problem = ref<string | null>(null);

const documentsOf = (item: VaultItem) => item.files.filter((file) => file.role === 'document');
const items = computed(() => vault.state.value.items.filter((item) => documentsOf(item).length > 0));

watch(isOpen, (open) => {
  if (!open) return;
  selected.value = new Set();
  problem.value = null;
  if (vault.state.value.status !== 'ready') vault.load();
});

function toggle(id: string) {
  const next = new Set(selected.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected.value = next;
}

async function add() {
  isAdding.value = true;
  problem.value = null;
  const files: File[] = [];
  for (const item of items.value.filter((entry) => selected.value.has(entry.id))) {
    for (const file of documentsOf(item)) {
      const url = await vault.readFile(file);
      if (!url) {
        problem.value = EMAIL_VAULT_FAILED(file.name);
        continue;
      }
      try {
        const blob = await (await fetch(url)).blob();
        files.push(new File([blob], file.name, { type: file.mimeType || blob.type }));
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  }
  isAdding.value = false;
  if (problem.value && !files.length) return;
  emit('add', files);
  isOpen.value = false;
}
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="EMAIL_ATTACH_VAULT" width="narrow">
    <p v-if="vault.state.value.status !== 'ready'" role="status" class="py-6 text-sm text-subtle">{{ EMAIL_LOADING }}</p>
    <LayoutEmptyState v-else-if="!items.length" icon="IconFolderSolid" :title="EMAIL_VAULT_EMPTY_TITLE" :message="EMAIL_VAULT_EMPTY_MESSAGE" class="py-6" />
    <ul v-else class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
      <li v-for="item in items" :key="item.id">
        <label class="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface has-focus-visible:bg-surface">
          <input type="checkbox" :checked="selected.has(item.id)" class="size-4 accent-brand" @change="toggle(item.id)" />
          <span class="flex min-w-0 flex-col">
            <span translate="no" class="truncate text-sm font-medium text-heading">{{ item.title }}</span>
            <span class="text-xs text-subtle">{{ EMAIL_VAULT_FILES(VAULT_CATEGORY_TITLES[item.category], documentsOf(item).length) }}</span>
          </span>
        </label>
      </li>
    </ul>
    <p v-if="problem" role="alert" class="mt-3 rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
    <template #footer>
      <button
        type="button"
        :disabled="!selected.size || isAdding"
        class="min-h-11 w-full rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
        @click="add"
      >
        {{ isAdding ? EMAIL_CONNECTING : EMAIL_VAULT_ADD(selected.size) }}
      </button>
    </template>
  </VaultSheet>
</template>
