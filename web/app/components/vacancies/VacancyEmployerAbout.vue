<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';

// "Over {bedrijf}" on a vacancy (iOS EmployerAboutSection): what PAVE already knows (the place, whether it is an
// agency), and on request what Ayla finds on the web, with its sources. Nothing is looked up before you ask.
const props = defineProps<{
  vacancy: Vacancy;
}>();

const { state, canLookUp, lookUp } = useCompanyAbout(
  () => props.vacancy.company,
  () => props.vacancy.city,
);
const titleId = useId();
const sharing = useSharing();

/** A share with this company, by its name in the recipient's organisation, while it still runs (iOS). */
const share = computed(() => {
  const company = props.vacancy.company.toLowerCase();
  return sharing.state.value.shares.find((entry) => {
    const organisation = entry.recipientOrganisation?.trim().toLowerCase();
    return organisation && isShareLive(entry) && (organisation.includes(company) || company.includes(organisation));
  }) ?? null;
});

onMounted(() => {
  if (sharing.state.value.status !== 'ready') void sharing.loadShares();
});

const found = computed(() => (state.value.status === 'found' ? state.value.about : null));
const details = computed(() => {
  const about = found.value;
  if (!about) return [];
  return [about.sector, about.size, about.locations.join(', ')].filter(Boolean);
});
const website = computed(() => (found.value ? companyWebsiteUrl(found.value) : null));
const link = 'rounded text-brand underline hover:text-ink focus-visible:outline-2 focus-visible:outline-brand';
</script>

<template>
  <section :aria-labelledby="titleId" class="flex flex-col gap-3">
    <h3 :id="titleId" class="text-sm font-semibold text-heading">{{ employerTitle(vacancy.company) }}</h3>
    <ul class="flex flex-col gap-2 text-sm text-subtle">
      <li v-if="vacancy.city" class="flex items-center gap-2">
        <PaveAssetIcon name="IconVaultBuildingOutline" class="size-4.5 text-brand" />
        <span translate="no">{{ vacancy.company }} · {{ vacancy.city }}</span>
      </li>
      <li v-if="isVacancyAgency(vacancy.company)" class="flex items-center gap-2">
        <PaveAssetIcon name="IconVaultBuildingOutline" class="size-4.5 text-brand" />
        {{ EMPLOYER_AGENCY }}
      </li>
      <li v-if="share" class="text-xs font-medium text-brand">{{ employerShared(share.recipientName, share.looks.length) }}</li>
    </ul>

    <div v-if="found" class="flex flex-col gap-3">
      <p class="text-sm text-ink">{{ found.about }}</p>
      <p v-if="details.length" class="text-xs text-subtle">{{ details.join(' · ') }}</p>
      <ul v-if="found.facts.length" class="flex flex-col gap-2 rounded-2xl bg-tint p-3.5">
        <li v-for="fact in found.facts" :key="fact.label" class="flex items-start gap-2.5">
          <PaveAssetIcon name="IconCheckBadgeSolid" class="mt-0.5 size-4 text-brand" />
          <span class="flex flex-col">
            <span class="text-sm font-semibold text-heading">{{ fact.label }}</span>
            <span class="text-xs text-subtle">{{ fact.text }}</span>
          </span>
        </li>
      </ul>
      <a v-if="website" :href="website" target="_blank" rel="noopener noreferrer" :class="link" class="inline-flex items-center gap-1.5 self-start text-sm font-medium">
        {{ found.website }}
        <PaveAssetIcon name="IconArrowRight" class="size-3" />
        <span class="sr-only">{{ EMPLOYER_OPENS_OUTSIDE }}</span>
      </a>
      <div class="flex flex-col gap-1 text-xs text-subtle">
        <p>{{ EMPLOYER_SOURCES }}</p>
        <a
          v-for="source in found.sources"
          :key="source.url"
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
          :class="link"
          class="self-start truncate py-0.5"
        >
          {{ source.title }}
        </a>
        <p>{{ employerFoundBy(found.foundAt) }}</p>
      </div>
    </div>

    <p v-else-if="state.status === 'looking'" role="status" class="flex min-h-11 items-center gap-2.5 text-xs text-subtle">
      <span class="size-4 animate-spin rounded-full border-2 border-brand-soft border-t-brand motion-reduce:animate-none" aria-hidden="true" />
      {{ employerLooking(vacancy.company) }}
    </p>

    <template v-else>
      <p v-if="state.status === 'nothing'" role="status" class="text-xs text-subtle">{{ employerNothing(vacancy.company) }}</p>
      <p v-if="state.status === 'failed'" role="alert" class="text-xs text-status-rejected">{{ EMPLOYER_FAILED }}</p>
      <div v-if="canLookUp && state.status !== 'nothing'" class="flex flex-col gap-1.5">
        <button
          type="button"
          class="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-card-line bg-white px-4 text-sm font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="lookUp"
        >
          <LayoutAylaGlyph class="h-3.5 w-3 text-brand" />
          {{ state.status === 'failed' ? EMPLOYER_TRY_AGAIN : EMPLOYER_LOOK_UP }}
        </button>
        <p class="text-xs text-subtle">{{ EMPLOYER_LOOK_UP_HINT }}</p>
      </div>
    </template>
  </section>
</template>
