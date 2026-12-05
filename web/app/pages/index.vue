<script setup lang="ts">
definePageMeta({ showsChats: true });
useHead({ title: 'Ayla - PAVE' });

// Pills under the intro (Figma Start), each opening with Ayla's chatbox on it, as on the iPhone. Kluis, Plan and Profiel
// until you choose others in Instellingen › Weergave.
const homeShortcuts = useHomeShortcuts();
const shortcuts = homeShortcuts.shortcuts;

const conversation = useAylaConversation();
// The first answer of a chat begun here arrives before the chat has its own page: it makes no notification.
useOpenChatPresence(() => conversation.state.value.conversationId);
const account = useAccount();

// The name comes from the account the menu and the settings use too: it is kept in this browser, so the greeting is
// there at once instead of after a question to the database.
const hasAskedAccount = ref(false);
const isAccountLoaded = computed(() => account.state.value.isLoaded || hasAskedAccount.value);
const heading = computed(() => getHomeHeading(account.state.value.fullName));

onMounted(async () => {
  // A choice made on another device or on the iPhone.
  void homeShortcuts.load();
  conversation.startNew();
  watch(conversation.questionForNewChat, (question) => {
    if (question === null) return;
    conversation.startNew();
    conversation.questionToEdit.value = question;
    conversation.questionForNewChat.value = null;
    conversation.focusComposer();
  }, { immediate: true });
  await account.load();
  // Also when the account could not be read: the greeting then shows without a name.
  hasAskedAccount.value = true;
});
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <AylaTitleBar :shows-title="false" />
    <AylaChatView>
      <template #empty>
        <div
          class="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center"
        >
          <AylaTypingTitle :text="heading" :is-ready="isAccountLoaded" />
          <p class="mt-3 max-w-105.25 text-sm font-medium text-subtle">
            {{ AYLA_HOME_INTRO }}
          </p>
          <ul v-if="shortcuts.length" data-page-onboarding="ayla-shortcuts" class="mt-5.75 flex flex-wrap justify-center gap-3.5">
            <li v-for="shortcut in shortcuts" :key="shortcut.id">
              <NuxtLink
                :to="shortcut.path"
                class="inline-flex h-10.75 items-center gap-1.5 rounded-pill bg-tint px-4.75 font-heading text-xs font-semibold text-heading hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <PaveAssetIcon :name="shortcut.icon" :class="shortcut.iconClass" class="text-brand" />
                {{ shortcut.label }}
              </NuxtLink>
            </li>
          </ul>
          <AylaDeadlineCard class="mt-5.5" />
        </div>
      </template>
    </AylaChatView>
  </div>
</template>
