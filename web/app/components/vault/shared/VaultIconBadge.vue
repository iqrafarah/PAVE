<script setup lang="ts">
// The round white badge used when there is no logo (iOS VaultLogoAvatar and CompanyIconBadge): a file icon for the
// evidence's file (PDF, Word, text or photo, public/images/vault/files) when it has one, otherwise a building. Never
// the first letter of the organisation.
const props = defineProps<{
  size: number;
  // The first document of the evidence; its kind decides the icon.
  fileName?: string | null;
}>();

const FILE_ICONS: Record<string, string> = {
  pdf: 'pdf',
  doc: 'word',
  docx: 'word',
  txt: 'text',
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  heic: 'image',
};

const fileIcon = computed(() => {
  const name = props.fileName?.trim() ?? '';
  if (!name) return null;
  return `/images/vault/files/${FILE_ICONS[getExtension(name)] ?? 'text'}.svg`;
});
</script>

<template>
  <span
    class="flex shrink-0 items-center justify-center rounded-full border border-card-border bg-white text-brand"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
  >
    <img v-if="fileIcon" :src="fileIcon" alt="" class="block" :style="{ width: `${size * 0.6}px`, height: `${size * 0.6}px` }" />
    <PaveAssetIcon v-else name="IconBuilding" :style="{ width: `${size * 0.34}px`, height: `${size * 0.34}px` }" />
  </span>
</template>
