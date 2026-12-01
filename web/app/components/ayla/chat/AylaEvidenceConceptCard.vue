<script setup lang="ts">
import type { AylaVaultItemProposal } from '~/types/ayla';
import type { VaultItemCategory } from '~/types/vault';

// Evidence built up together in the chat (iOS AylaEvidenceConceptCard): what Ayla has so far, the fields still
// missing, and the web's two ways into the vault under it. Nothing is in the vault before the user chooses one.
const props = defineProps<{
  item: AylaVaultItemProposal;
  // The item of this card is in the vault now.
  isAdded: boolean;
  isSaving: boolean;
  // The choices already stand under Ayla's question in the tray: the card does not repeat them.
  hidesChoices: boolean;
}>();

const emit = defineEmits<{
  add: [];
  fillMyself: [];
}>();

const titleId = useId();

const period = computed(() =>
  itemPeriod({
    startDate: props.item.startDate ?? null,
    endDate: props.item.endDate ?? null,
    issuedOn: props.item.issuedOn ?? null,
    isCurrent: props.item.isCurrent ?? false,
  }),
);
const organisation = computed(() => [props.item.organisationName, props.item.organisationLocation].filter(Boolean).join(', '));
const isComplete = computed(() => Boolean(props.item.title.trim()) && (Boolean(props.item.organisationName) || Boolean(period.value)));
const heading = computed(() => (props.isAdded ? AYLA_CONCEPT_ADDED : isComplete.value ? AYLA_CONCEPT_READY : AYLA_CONCEPT_TITLE));
const rows = computed(() => [
  { label: AYLA_CONCEPT_ROWS.kind, value: VAULT_CATEGORY_TITLES[props.item.category as VaultItemCategory] ?? VAULT_CATEGORY_TITLES.other },
  { label: AYLA_CONCEPT_ROWS.title, value: props.item.title.trim() },
  { label: AYLA_CONCEPT_ROWS.organisation, value: organisation.value },
  { label: AYLA_CONCEPT_ROWS.period, value: period.value ?? '' },
  { label: AYLA_CONCEPT_ROWS.description, value: props.item.description?.trim() ?? '' },
  { label: AYLA_CONCEPT_ROWS.skills, value: (props.item.skills ?? []).join(', ') },
]);
const files = computed(() => props.item.attachments ?? []);
</script>

<template>
  <section :aria-labelledby="titleId" class="flex flex-col gap-3.5 rounded-2xl border border-card-line bg-white p-4">
    <header class="flex items-center gap-2.5">
      <span v-if="isAdded" class="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-white" aria-hidden="true">
        <LayoutIcon name="check" class="!size-3 stroke-[3]" />
      </span>
      <LayoutIcon v-else name="file" class="text-brand" />
      <h2 :id="titleId" class="text-sm font-semibold text-heading">{{ heading }}</h2>
    </header>

    <dl class="flex flex-col gap-2">
      <div v-for="row in rows" :key="row.label" class="flex gap-2.5 text-sm">
        <dt class="w-24 shrink-0 text-subtle">{{ row.label }}</dt>
        <dd translate="no" class="min-w-0 flex-1 break-words" :class="row.value ? 'text-heading' : 'text-subtle'">
          {{ row.value || AYLA_CONCEPT_UNKNOWN }}
        </dd>
      </div>
    </dl>

    <div v-if="files.length" class="flex flex-col gap-1.5">
      <p class="text-xs text-subtle">{{ AYLA_CONCEPT_FILES }}</p>
      <ul class="flex flex-wrap gap-1.5">
        <li v-for="file in files" :key="file" translate="no" class="max-w-full truncate rounded-lg bg-tint px-2.5 py-1 text-xs font-medium text-heading">
          {{ file }}
        </li>
      </ul>
    </div>

    <template v-if="!isAdded">
      <p v-if="!isComplete" class="text-xs text-subtle">{{ AYLA_CONCEPT_HINT }}</p>
      <div v-if="!hidesChoices" class="flex flex-wrap gap-2">
        <button
          type="button"
          :disabled="isSaving"
          class="flex min-h-11 flex-[1_1_9rem] items-center justify-center rounded-pill bg-brand px-4 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          @click="emit('add')"
        >
          {{ AYLA_FILL_BY_AYLA }}
        </button>
        <button
          type="button"
          :disabled="isSaving"
          class="flex min-h-11 flex-[1_1_9rem] items-center justify-center rounded-pill bg-tint px-4 text-sm font-medium text-heading hover:bg-brand/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          @click="emit('fillMyself')"
        >
          {{ AYLA_FILL_MYSELF }}
        </button>
      </div>
    </template>
  </section>
</template>
