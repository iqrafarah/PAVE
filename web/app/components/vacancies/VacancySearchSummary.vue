<script setup lang="ts">
import type { VacancySearch, VaultCategory } from '~/types/ayla';

// Above Ayla's vacancies (iOS VacancySearchSummary): what she searched for and which of your data she used. Nothing
// here is a guess: it is what the answer itself says. Unlike iOS, the web leaves the row out when she used none.
const props = defineProps<{
  search: VacancySearch | null;
  usedData: VaultCategory[];
}>();

const used = computed(() => {
  const names = props.usedData.map((category) => VAULT_CATEGORY_PLURALS[category]?.toLowerCase()).filter(Boolean);
  return names.length ? vacancyUsedVault(names) : null;
});
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="search" class="text-xs text-subtle">{{ vacancySearchedFor(search) }}</p>
    <p v-if="used" class="flex min-h-11 items-center gap-2.5 rounded-xl bg-tint px-3.5 text-sm font-medium text-heading">
      <PaveAssetIcon name="IconFolderSolid" class="size-4.5 text-brand" />
      {{ used }}
    </p>
  </div>
</template>
