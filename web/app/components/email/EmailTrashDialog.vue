<script setup lang="ts">
import type { EmailDeletedThread } from '~/composables/email/useEmailMarks';

// "Recent verwijderd" for e-mail (iOS NotificationTrashScreen with EmailDeletedStore): conversations you deleted, each
// back from the bin of your mailbox for a week.
const isOpen = defineModel<boolean>('open', { required: true });

const email = useEmail();
const marks = useEmailMarks();
const restoring = ref<string | null>(null);
const problem = ref<string | null>(null);

const entries = computed(() => marks.state.value.deleted);

watch(isOpen, (open) => {
  if (open) problem.value = null;
});

async function restore(entry: EmailDeletedThread) {
  restoring.value = entry.id;
  problem.value = null;
  const { error } = await email.restoreThread(entry);
  restoring.value = null;
  problem.value = error;
}
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="EMAIL_RECENTLY_DELETED" width="narrow">
    <p class="-mt-2 mb-4 text-sm text-subtle">{{ EMAIL_TRASH_INTRO }}</p>
    <p v-if="problem" role="alert" class="mb-3 rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
    <LayoutEmptyState v-if="!entries.length" icon="IconTrash" :title="NOTIFICATIONS_TRASH_EMPTY_TITLE" :message="EMAIL_TRASH_EMPTY_MESSAGE" class="py-6" />
    <ul v-else class="flex flex-col divide-y divide-card-line overflow-hidden rounded-xl border border-card-line bg-white">
      <li v-for="entry in entries" :key="entry.id" class="flex items-center gap-3 px-4 py-3">
        <EmailAvatarStack :people="entry.people" :size="32" />
        <span class="flex min-w-0 flex-1 flex-col">
          <span translate="no" class="truncate text-sm font-medium text-heading">{{ entry.people.map(displayName).join(', ') || EMAIL_YOU }}</span>
          <span translate="no" class="truncate text-xs text-subtle">{{ entry.subject || EMAIL_NO_SUBJECT }}</span>
          <span class="text-xs font-medium text-brand">{{ NOTIFICATIONS_DAYS_LEFT(marks.daysLeftOf(entry)) }}</span>
        </span>
        <button
          type="button"
          :disabled="restoring !== null"
          class="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
          @click="restore(entry)"
        >
          {{ restoring === entry.id ? EMAIL_CONNECTING : EMAIL_RESTORE }}
        </button>
      </li>
    </ul>
  </VaultSheet>
</template>
