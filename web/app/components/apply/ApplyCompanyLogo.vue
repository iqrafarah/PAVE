<script setup lang="ts">
// The logo of the company of an application (iOS CompanyLogo): the one the vacancy came with, else the one looked up on
// the company's own site, else an icon: never a letter.
const props = defineProps<{ logoUrl?: string; company?: string; city?: string; size: number }>();

const logos = useCompanyLogos();
const lookedUp = ref<string | null>(null);
const failed = ref<string[]>([]);
const logo = computed(() => [props.logoUrl, lookedUp.value].find((url) => url && !failed.value.includes(url)) ?? null);
const box = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }));

async function lookUp() {
  lookedUp.value = null;
  const company = props.company?.trim() ?? '';
  // "Via werkzoeken.nl" names a job site, not the company: nothing is looked up.
  if (logo.value || !company || isVacancyViaSite(company)) return;
  const found = await logos.lookUp(company, props.city);
  if (company === props.company?.trim()) lookedUp.value = found;
}

function onError() {
  if (!logo.value) return;
  failed.value = [...failed.value, logo.value];
  if (!lookedUp.value) void lookUp();
}

onMounted(lookUp);
watch(() => [props.company, props.city, props.logoUrl], lookUp);
</script>

<template>
  <span class="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-card-border bg-tint text-brand" :style="box" aria-hidden="true">
    <img v-if="logo" :src="logo" alt="" class="size-full bg-white object-contain" loading="lazy" referrerpolicy="no-referrer" @error="onError" />
    <PaveAssetIcon v-else name="IconBuilding" class="size-2/5" />
  </span>
</template>
