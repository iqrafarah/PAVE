<script setup lang="ts">
import type { VaultItem } from '~/types/vault';

// Where a line comes from: a piece of evidence with its status, or typed by hand (iOS ApplicationSourceRow).
defineProps<{ item: VaultItem | null }>();
</script>

<template>
  <p class="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs font-medium text-subtle">
    <PaveAssetIcon :name="item ? 'IconVaultBuildingOutline' : 'IconPencilSquareOutline'" class="size-3.5 shrink-0" />
    <span class="min-w-0 flex-1 truncate">{{ item ? `${APPLY_FROM_VAULT}: ${item.title}` : APPLY_TYPED_BY_HAND }}</span>
    <VaultStatusBadge v-if="item" :status="item.status" />
  </p>
</template>
