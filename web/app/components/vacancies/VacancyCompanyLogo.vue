<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// The company's logo in the round badge of a vacancy (iOS CompanyLogo): the one the vacancy came with, else the one
// looked up on the company's own site, else a building. Never a letter.
const props = defineProps<{
  vacancy: Pick<Vacancy, 'company' | 'city' | 'logoUrl'>;
  small?: boolean;
}>();

const logos = useCompanyLogos();
const lookedUp = ref<string | null>(null);
const failed = ref<string[]>([]);

const logo = computed(() => [props.vacancy.logoUrl, lookedUp.value].find((url) => url && !failed.value.includes(url)) ?? null);

async function lookUp() {
  lookedUp.value = null;
  // "Via werkzoeken.nl" names a job site, not the company: nothing is looked up.
  if (logo.value || !props.vacancy.company.trim() || isVacancyViaSite(props.vacancy.company)) return;
  const company = props.vacancy.company;
  const found = await logos.lookUp(company, props.vacancy.city);
  if (company === props.vacancy.company) lookedUp.value = found;
}

function onError() {
  if (!logo.value) return;
  failed.value = [...failed.value, logo.value];
  if (!lookedUp.value) lookUp();
}

onMounted(lookUp);
watch(() => [props.vacancy.company, props.vacancy.city, props.vacancy.logoUrl], lookUp);
</script>

<template>
  <span
    :class="small ? 'size-10' : 'size-14'"
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-card-line"
    aria-hidden="true"
  >
    <!-- Logos are drawn for a white ground, so the badge stays white in dark mode too. -->
    <span v-if="logo" class="flex size-full items-center justify-center bg-[white]">
      <img :src="logo" alt="" class="size-3/5 object-contain" @error="onError" />
    </span>
    <span v-else class="flex size-full items-center justify-center bg-tint text-brand">
      <PaveAssetIcon name="IconBuilding" :class="small ? 'size-4' : 'size-5'" />
    </span>
  </span>
</template>
