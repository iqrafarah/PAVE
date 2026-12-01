<script setup lang="ts">
import type { ApplyDraft } from '~/types/apply';

// All applications in one list (iOS ApplicationsList): by where they stand, concept first, then sent, interview, offer,
// and rejected last. Within a group the nearest deadline comes first. A label says where each comes from, and the chips
// on top show only one source. A click opens Mijn sollicitatie.
type Source = keyof typeof APPLY_SOURCE_NAMES;

const applications = useApplications();
const source = ref<Source | null>(null);
const deleting = ref<ApplyDraft | null>(null);
const problem = ref<string | null>(null);
const confirm = useTemplateRef<{ open: () => void }>('confirmRef');
const filterId = useId();

const state = computed(() => applications.state.value);
const sourceOf = (draft: ApplyDraft): Source => (draft.vacancy.source === 'own' ? 'own' : 'ayla');
const sources = computed(() => (['ayla', 'own'] as Source[]).filter((kind) => state.value.drafts.some((draft) => sourceOf(draft) === kind)));
const groups = computed(() =>
  APPLY_STATUS_ORDER.map((status) => ({
    status,
    drafts: state.value.drafts
      .filter((draft) => applyTracking(draft).status === status && (source.value === null || sourceOf(draft) === source.value))
      .sort(applyListOrder),
  })).filter((group) => group.drafts.length > 0),
);

function askDelete(draft: ApplyDraft) {
  deleting.value = draft;
  confirm.value?.open();
}

async function remove() {
  const draft = deleting.value;
  if (!draft) return;
  problem.value = (await applications.remove(draft.vacancy.id)) ? null : APPLY_DELETE_FAILED;
  if (source.value && !sources.value.includes(source.value)) source.value = null;
}

const sharing = useSharing();
onMounted(() => {
  void applications.load();
  void sharing.loadShares();
});
</script>

<template>
  <div class="flex flex-col gap-5">
    <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>

    <p v-if="state.status === 'idle' || state.status === 'loading'" role="status" class="py-10 text-center text-sm text-subtle">{{ APPLY_LOADING }}</p>
    <VacancyEmptyState v-else-if="state.status === 'unavailable'" icon="IconBriefcase" icon-class="size-6" :title="APPLY_APPLICATIONS_TITLE" :message="APPLY_NOT_AVAILABLE" class="py-12" />
    <div v-else-if="state.status === 'failed'" class="flex flex-col items-center gap-3 py-12 text-center">
      <p class="text-sm text-subtle">{{ APPLY_LOAD_FAILED }}</p>
      <button type="button" :class="APPLY_LINK_BUTTON" @click="applications.load()">{{ APPLY_RETRY }}</button>
    </div>

    <div v-else-if="!state.drafts.length" class="flex flex-col items-center gap-5 py-10">
      <VacancyEmptyState icon="IconBriefcase" icon-class="size-6" :title="APPLY_EMPTY_TITLE" :message="APPLY_EMPTY" />
      <NuxtLink :to="APPLY_NEW_OWN_ROUTE" :class="APPLY_SECONDARY_BUTTON">{{ APPLY_NEW }}</NuxtLink>
    </div>

    <template v-else>
      <NuxtLink
        :to="APPLY_NEW_OWN_ROUTE"
        :class="APPLY_CARD"
        class="flex items-center gap-3 p-3 text-base font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span class="flex size-11 items-center justify-center rounded-xl bg-tint text-brand" aria-hidden="true"><PaveAssetIcon name="IconPlus" class="size-4" /></span>
        {{ APPLY_NEW }}
      </NuxtLink>

      <div v-if="sources.length > 1" role="group" :aria-labelledby="filterId" class="flex flex-wrap gap-2">
        <span :id="filterId" class="sr-only">{{ APPLY_SOURCE_FILTER }}</span>
        <button type="button" :aria-pressed="source === null" :class="applyChip(source === null)" @click="source = null">{{ APPLY_SOURCE_ALL }}</button>
        <button v-for="kind in sources" :key="kind" type="button" :aria-pressed="source === kind" :class="applyChip(source === kind)" @click="source = kind">
          {{ APPLY_SOURCE_NAMES[kind] }}
        </button>
      </div>

      <section v-for="group in groups" :key="group.status" class="flex flex-col gap-2.5">
        <h2 :class="APPLY_SECTION_TITLE">{{ applyStatusCount(group.status, group.drafts.length) }}</h2>
        <ul class="grid gap-2.5 lg:grid-cols-2">
          <ApplyApplicationRow v-for="draft in group.drafts" :key="draft.vacancy.id" :draft="draft" @delete="askDelete(draft)" />
        </ul>
      </section>
    </template>

    <LayoutConfirmSheet
      ref="confirmRef"
      :title="applyDeleteQuestion(deleting?.vacancy.company ?? '')"
      :message="APPLY_DELETE_HINT"
      :confirm-label="APPLY_DELETE"
      @confirm="remove"
    />
  </div>
</template>
