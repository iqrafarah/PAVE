<script setup lang="ts">
// The round logo on a vault card (Figma "image 4"): the organisation's logo when the item is linked to one, otherwise
// an icon for its file or a building (VaultIconBadge), never a letter. A logo that does not load also falls back to
// that. With `looksUp` an organisation without a logo gets the one from its own website (iOS CompanyLogo).
const props = defineProps<{
  name: string;
  logoUrl: string | null;
  size: number;
  fileName?: string | null;
  looksUp?: boolean;
}>();

const found = useOrganisationLogo(() => (props.looksUp && !props.logoUrl ? props.name : null));
const shownUrl = computed(() => props.logoUrl ?? found.value);
const hasFailed = ref(false);
watch(shownUrl, () => (hasFailed.value = false));
</script>

<template>
  <span
    v-if="shownUrl && !hasFailed"
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-card-border bg-white"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
  >
    <img :src="shownUrl" alt="" class="size-full object-cover" loading="lazy" referrerpolicy="no-referrer" @error="hasFailed = true" />
  </span>
  <VaultIconBadge v-else :size="size" :file-name="fileName" />
</template>
