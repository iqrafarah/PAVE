<script setup lang="ts">
import type { ApplyDraft } from '~/types/apply';

// One application in the overview: the company, the job, where it comes from, how close the deadline is, and when it
// last changed with your note (iOS ApplicationRow).
const props = defineProps<{ draft: ApplyDraft }>();
const emit = defineEmits<{ delete: [] }>();

const vacancy = computed(() => props.draft.vacancy);
const tracking = computed(() => applyTracking(props.draft));
const distance = computed(() => applyOpenDeadline(props.draft, new Date()));
const source = computed(() => (vacancy.value.source === 'own' ? APPLY_SOURCE_NAMES.own : APPLY_SOURCE_NAMES.ayla));
const changed = computed(() => applyChangedOn(fromSwiftDate(props.draft.updatedAt)));
const sharing = useSharing();
/** Shared now for this application: how often it was looked at (iOS ApplicationRow). */
const liveShare = computed(() => sharing.state.value.shares.find((share) => share.content.vacancyID === vacancy.value.id && isShareLive(share)) ?? null);
</script>

<template>
  <li :class="APPLY_CARD" class="relative flex items-start gap-3.5 p-4 hover:bg-surface has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand">
    <ApplyCompanyLogo :logo-url="vacancy.logoUrl" :company="vacancy.company" :city="vacancy.city" :size="44" />
    <div class="flex min-w-0 flex-1 flex-col gap-2">
      <div class="flex min-w-0 flex-col gap-0.5">
        <!-- The link covers the whole card; the delete button lies on top of it. -->
        <NuxtLink :to="applyRoute(vacancy.id)" class="break-words text-base font-semibold text-heading outline-none after:absolute after:inset-0 after:rounded-2xl">
          {{ vacancy.title }}
        </NuxtLink>
        <span class="break-words text-sm text-subtle">{{ vacancy.company }}</span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <ApplyStatusBadge :status="tracking.status" />
        <span class="inline-flex h-6 items-center rounded-md bg-chip px-2 text-xs font-medium text-subtle">{{ source }}</span>
        <span
          v-if="distance"
          :class="applyDeadlineIsUrgent(distance) ? 'bg-status-rejected-surface text-status-rejected' : 'bg-chip text-heading'"
          class="inline-flex h-6 items-center rounded-md px-2 text-xs font-medium"
        >
          <span class="sr-only">{{ APPLY_DEADLINE }}:</span>
          {{ applyDeadlineText(distance) }}
        </span>
        <span v-if="liveShare" class="inline-flex h-6 items-center rounded-md bg-tint px-2 text-xs font-medium text-brand">{{ applySharedLooks(liveShare.looks.length) }}</span>
      </div>
      <p class="line-clamp-2 break-words text-xs text-subtle">{{ changed }}<template v-if="tracking.note"> · {{ tracking.note }}</template></p>
    </div>
    <button
      type="button"
      :aria-label="`${APPLY_DELETE}: ${vacancy.title}, ${vacancy.company}`"
      :title="APPLY_DELETE"
      class="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-field text-subtle hover:bg-status-rejected-surface hover:text-danger focus-visible:outline-2 focus-visible:outline-brand"
      @click="emit('delete')"
    >
      <PaveAssetIcon name="IconTrash" class="size-4" />
    </button>
  </li>
</template>
