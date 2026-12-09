<script setup lang="ts">
import type { AylaScreen } from '~/types/ayla';

const props = defineProps<{
  screen: AylaScreen;
  // The piece of evidence her answer points to (screen vaultItem), and the chat the page opens beside.
  itemId?: string;
  conversationId?: string | null;
}>();

const router = useRouter();
const vault = useVault();

// One piece of evidence opens in the vault, with its title on the button (iOS AylaNavigationButton).
const item = computed(() =>
  props.screen === 'vaultItem' && props.itemId ? (vault.state.value.items.find((entry) => entry.id === props.itemId) ?? null) : null,
);

// Only screens that exist on the web get a button; nothing opens by itself.
const screenRoute = computed(() => {
  const found = getScreenRoute(props.screen === 'vaultItem' ? 'vault' : props.screen);
  if (!found || !hasPageAt(router.getRoutes(), found.path)) return null;
  return found;
});

// The chat goes along, so the conversation carries on beside the page.
const to = computed(() => {
  const path = screenRoute.value?.path;
  if (!path) return null;
  const chat = props.conversationId ?? null;
  if (item.value) return evidencePage(item.value.id, chat);
  return path === '/' ? path : placeWithChat(path, { path, query: {} }, chat);
});

onMounted(() => {
  if (props.screen === 'vaultItem' && vault.state.value.status !== 'ready') vault.load();
});
</script>

<template>
  <NuxtLink
    v-if="to && screenRoute"
    :to="to"
    class="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-brand px-4 text-sm font-medium text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
  >
    {{ getOpenScreenLabel(item ? item.title : screenRoute.name) }}
  </NuxtLink>
</template>
