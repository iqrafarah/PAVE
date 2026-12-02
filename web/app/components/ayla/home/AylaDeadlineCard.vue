<script setup lang="ts">
import type { ApplyDeadlineDistance, ApplyDraft } from '~/types/apply';

// On the start screen (iOS AylaDeadlineCard): the concept application whose deadline is closest, within three days.
const applications = useApplications();

const near = computed(() => {
  const now = new Date();
  const close: { draft: ApplyDraft; distance: ApplyDeadlineDistance; deadline: number }[] = [];
  for (const draft of applications.state.value.drafts) {
    const distance = applyOpenDeadline(draft, now);
    if (!distance || distance.kind === 'overdue' || (distance.kind === 'upcoming' && distance.days > 3)) continue;
    close.push({ draft, distance, deadline: Number(applyTracking(draft).deadline ?? 0) });
  }
  return close.sort((a, b) => a.deadline - b.deadline)[0] ?? null;
});

// Every time the start screen shows, so a deadline set on the iPhone is there too.
onMounted(() => void applications.load());
</script>

<template>
  <Transition name="motion-rise">
  <NuxtLink
    v-if="near"
    :to="applyRoute(near.draft.vacancy.id)"
    :title="APPLY_OPEN_APPLICATION"
    class="flex w-full max-w-85 items-center gap-3 rounded-[1.125rem] border border-card-border bg-white p-3 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
  >
    <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint">
      <PaveAssetIcon name="IconBriefcaseSolid" class="size-4.5 text-brand" />
    </span>
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="font-heading text-xs font-semibold text-heading">{{ applyDeadlineCard(near.distance) }}</span>
      <span class="truncate text-xs text-subtle">{{ near.draft.vacancy.title }} bij {{ near.draft.vacancy.company }}</span>
    </span>
    <PaveAssetIcon name="IconChevronRight" class="size-3 shrink-0 text-subtle" />
  </NuxtLink>
  </Transition>
</template>
