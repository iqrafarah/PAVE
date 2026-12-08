<script setup lang="ts">
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';
import type { MainPlace } from '~/utils/layout/mainMenu';
// The rail on wide screens: the same places and icons as the menu on small screens and on the iPhone
// (MAIN_PLACES, the Figma icons from the iPhone app). The PAVE logo opens the chat history.
const route = useRoute();
const unreadCount = useBellCount();
const { unreadCount: unreadMessages } = useEmail();
// "Meldingen, 3 ongelezen" for a screen reader; the badge itself is hidden from it.
const notificationsLabel = computed(() =>
  unreadCount.value ? `${MENU_NOTIFICATIONS}, ${NOTIFICATIONS_UNREAD_COUNT(unreadCount.value)}` : MENU_NOTIFICATIONS,
);

/** Berichten has its own count of unread e-mail, as on iOS; the other places have none. */
function unreadOf(place: MainPlace) {
  return place.path === MESSAGES_PATH ? unreadMessages.value : 0;
}

function placeLabel(place: MainPlace) {
  const unread = unreadOf(place);
  return unread ? `${place.label}, ${NOTIFICATIONS_UNREAD_COUNT(unread)}` : place.label;
}
const router = useRouter();
const { isCollapsed, toggleFromLogo } = useAylaPanel();
// A chat that is open goes along to the next place, so you keep working in it there.
const carry = useChatCarry();

const hasChats = computed(() => route.meta.showsChats === true);
const isChatsOpen = computed(() => hasChats.value && !isCollapsed.value);

const SETTINGS_PATH = '/instellingen';
const LATER_PLACES = MAIN_PLACES.filter((place) => place.icon !== 'ayla');
const aylaPlace = MAIN_PLACES[0];

// "Wat Ayla over je weet" is part of the settings, as on iOS.
const isSettingsActive = computed(() => route.path.startsWith(SETTINGS_PATH) || route.path === MEMORY_PAGE_PATH);
const isAylaActive = computed(() => (aylaPlace ? isPlaceActive(aylaPlace, route.path) : false));

function hasPage(path: string) {
  return hasPageAt(router.getRoutes(), path);
}
</script>

<template>
  <nav
    aria-label="Hoofdmenu"
    class="flex w-18 shrink-0 flex-col items-center border-r border-rail-line bg-surface pb-4 pt-3.25"
  >
    <!-- The PAVE logo is the only thing that opens (and closes) the chat history. -->
    <button
      type="button"
      :aria-label="isChatsOpen ? AYLA_CLOSE_PANEL : AYLA_OPEN_CHATS"
      :aria-expanded="isChatsOpen"
      class="flex h-12.25 w-12.75 items-center justify-center rounded-md bg-tint hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"
      data-panel-opener
      data-onboarding="menu-button"
      @click="toggleFromLogo(hasChats)"
    >
      <LayoutPaveLogo decorative class="h-5.5 w-10.5" />
    </button>

    <ul class="mt-5.25 flex flex-col gap-3.75">
      <li>
        <NuxtLink
          :to="carry.to('/')"
          data-onboarding="ayla"
          :aria-current="isAylaActive ? 'page' : undefined"
          title="Ayla"
          :class="isAylaActive ? 'border-brand bg-brand text-white' : 'border-tile bg-tile text-brand'"
          class="flex h-9.5 w-10.25 items-center justify-center rounded-lg border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <LayoutAylaGlyph class="h-4.25 w-3.75" />
          <span class="sr-only">Ayla</span>
        </NuxtLink>
      </li>
      <li v-for="place in LATER_PLACES" :key="place.label">
        <NuxtLink
          v-if="hasPage(place.path)"
          :to="carry.to(place.path)"
          :data-onboarding="({ '/kluis': 'vault', '/vacatures': 'vacancies', '/plan': 'plan', '/berichten': 'messages', '/profiel': 'profile' } as Record<string, string>)[place.path]"
          :title="place.label"
          :aria-current="isPlaceActive(place, route.path) ? 'page' : undefined"
          :class="isPlaceActive(place, route.path) ? 'bg-brand text-white' : 'bg-tile text-brand'"
          class="relative flex h-9.5 w-10.25 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-brand"
        >
          <PaveAssetIcon v-if="place.icon !== 'ayla'" :name="place.icon as PaveAssetIconName" class="size-5" />
          <span class="sr-only">{{ placeLabel(place) }}</span>
          <LayoutUnreadBadge :count="unreadOf(place)" />
        </NuxtLink>
        <button
          v-else
          type="button"
          disabled
          :title="`${place.label}: ${AYLA_NOT_AVAILABLE_YET}`"
          class="flex h-9.5 w-10.25 cursor-not-allowed items-center justify-center rounded-lg bg-tile text-heading"
        >
          <PaveAssetIcon v-if="place.icon !== 'ayla'" :name="place.icon as PaveAssetIconName" class="size-5" />
          <span class="sr-only">{{ place.label }} ({{ AYLA_NOT_AVAILABLE_YET }})</span>
        </button>
      </li>
    </ul>

    <div class="mt-auto flex flex-col items-center gap-3.5">
      <!-- The bell above Instellingen, as in the menu on a phone and on iOS. -->
      <NuxtLink
        :to="carry.to('/meldingen')"
        data-onboarding="notifications"
        :title="MENU_NOTIFICATIONS"
        :aria-current="route.path === '/meldingen' ? 'page' : undefined"
        :class="route.path === '/meldingen' ? 'bg-brand text-white' : 'bg-tile text-brand'"
        class="relative flex size-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <PaveAssetIcon name="IconBellSolid" class="size-5" />
        <span class="sr-only">{{ notificationsLabel }}</span>
        <LayoutUnreadBadge :count="unreadCount" />
      </NuxtLink>
      <NuxtLink
        :to="carry.to(SETTINGS_PATH)"
        data-onboarding="settings"
        :aria-current="isSettingsActive ? 'page' : undefined"
        :class="isSettingsActive ? 'bg-brand text-white' : 'bg-tile text-brand'"
        class="flex size-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        :title="SETTINGS_TITLE"
      >
        <PaveAssetIcon name="IconSettings" class="size-6" />
        <span class="sr-only">{{ SETTINGS_TITLE }}</span>
      </NuxtLink>
      <!-- Your photo, or the first letter of your name when there is no photo yet (iOS AccountBadge). -->
      <LayoutAccountMenu class="mt-0.75" />
    </div>
  </nav>
</template>
