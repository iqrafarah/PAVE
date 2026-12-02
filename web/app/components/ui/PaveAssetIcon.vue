<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// An icon of the iOS app by its asset name (`Image(.iconFolderSolid)` is `IconFolderSolid`), in the current text colour.
const props = defineProps<{
  name: PaveAssetIconName;
}>();

const src = computed(() => `/images/icons/${props.name}.svg`);
</script>

<template>
  <VaultIcon :src="src" />
</template>
