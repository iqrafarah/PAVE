<script setup lang="ts">
// Meldingen › Van werkgevers (iOS NotificationsScreen with NotificationInvitationRow): the demo's invitation for a first
// talk, one row per application it arrived in, in the same shape as the other rows. Opening it opens Mijn sollicitatie,
// where the invitation is read and a moment chosen. Folds away, and remembers that in this browser.
const STORAGE_KEY = 'pave-meldingen-employers-collapsed';

const applications = useApplications();
const isCollapsed = ref(false);
const listId = useId();

const invitations = computed(() => arrivedInvitations(applications.state.value.drafts));

onMounted(() => {
  if (applications.state.value.status !== 'ready') applications.load();
  try {
    isCollapsed.value = localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // Without storage it simply starts open.
  }
});

watch(isCollapsed, (collapsed) => {
  try {
    localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
  } catch {
    // Remembering is a convenience only.
  }
});
</script>

<template>
  <section v-if="invitations.length" :aria-label="APPLY_FROM_EMPLOYERS">
    <NotificationSectionHeader v-model:collapsed="isCollapsed" :title="APPLY_FROM_EMPLOYERS" :count="invitations.length" :controls="listId" />
    <ul v-show="!isCollapsed" :id="listId" class="mt-1 overflow-hidden rounded-2xl bg-white shadow-sm">
      <li v-for="draft in invitations" :key="draft.vacancy.id" class="group/li">
        <NuxtLink
          :to="applyRoute(draft.vacancy.id)"
          class="flex items-start gap-3 pl-4 hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          <span class="mt-3 flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-brand" aria-hidden="true">
            <PaveAssetIcon name="IconCalendarDaysSolid" class="size-4.5" />
          </span>
          <span class="flex min-w-0 flex-1 items-start gap-3 border-b border-card-line py-3 pr-4 group-last/li:border-b-0">
            <span class="min-w-0 flex-1">
              <span :class="draft.tracking!.invitation!.isRead ? 'font-medium' : 'font-semibold'" class="line-clamp-2 text-[0.9375rem] leading-snug text-heading">
                {{ APPLY_INVITATION_TITLE }}
              </span>
              <span translate="no" class="mt-0.5 block truncate text-[0.8125rem] text-subtle">{{ draft.vacancy.company }}</span>
            </span>
            <span class="flex shrink-0 flex-col items-end gap-1.5">
              <time
                :datetime="fromSwiftDate(draft.tracking!.invitation!.arrivesAt).toISOString()"
                :class="draft.tracking!.invitation!.isRead ? 'text-subtle' : 'text-brand'"
                class="text-xs"
              >
                {{ notificationTime(fromSwiftDate(draft.tracking!.invitation!.arrivesAt).toISOString()) }}
              </time>
              <span v-if="!draft.tracking!.invitation!.isRead" class="size-2 rounded-full bg-brand">
                <span class="sr-only">{{ NOTIFICATIONS_UNREAD }}</span>
              </span>
            </span>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
