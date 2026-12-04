<script setup lang="ts">
import type { NotificationTab } from '~/types/notifications';

// Above the list in Meldingen, as on iOS (NotificationsScreen): the search field, and Alles, Werk and Bewijs as one
// segmented control. Reading them all and "Recent verwijderd" are in the … at the top of the page.
const tab = defineModel<NotificationTab>('tab', { required: true });
const searchText = defineModel<string>('searchText', { required: true });

const searchId = useId();
const TABS: NotificationTab[] = ['all', 'applications', 'evidence'];
</script>

<template>
  <div data-page-onboarding="notifications-filters" class="flex shrink-0 flex-col gap-2.5">
    <label :for="searchId" class="flex h-10 items-center gap-2 rounded-full bg-white px-3.5 shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand">
      <PaveAssetIcon name="IconSearch" class="size-4 shrink-0 text-subtle" />
      <span class="sr-only">{{ NOTIFICATIONS_SEARCH }}</span>
      <input :id="searchId" v-model="searchText" type="search" :placeholder="NOTIFICATIONS_SEARCH" class="min-w-0 flex-1 bg-transparent text-sm text-heading outline-none placeholder:text-subtle" />
    </label>
    <div class="grid grid-cols-3 gap-0.5 rounded-full bg-tile p-0.5" role="group" :aria-label="NOTIFICATION_TABS_LABEL">
      <button
        v-for="option in TABS"
        :key="option"
        type="button"
        :aria-pressed="tab === option"
        :class="tab === option ? 'bg-white text-heading shadow-sm' : 'text-subtle hover:text-heading'"
        class="h-8 rounded-full text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand motion-reduce:transition-none"
        @click="tab = option"
      >
        {{ NOTIFICATION_TABS[option] }}
      </button>
    </div>
  </div>
</template>
