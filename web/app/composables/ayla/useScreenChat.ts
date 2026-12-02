/**
 * A page that Ayla's chat sits on, like the vault: a question asked here, or a chat picked in the list, stays on this
 * page (?chat=<id> in the address), so you keep talking with Ayla while the page is open.
 */
export function useScreenChat() {
  const route = useRoute();
  const conversation = useAylaConversation();
  const lock = useAylaChatLock();
  const chatId = computed(() => (typeof route.query.chat === 'string' ? route.query.chat : null));

  async function showChat(id: string | null) {
    if (id) {
      // A locked chat only opens on its own page, which asks for the PIN first.
      if (lock.state.value.status === 'idle') await lock.load();
      if (lock.isLocked(id)) return navigateTo(`/ayla/${id}`, { replace: true });
      if (conversation.state.value.conversationId !== id) conversation.open(id);
    } else if (conversation.state.value.conversationId || conversation.state.value.messages.length) {
      conversation.startNew();
    }
  }

  watch(chatId, showChat);
  useOpenChatPresence(() => conversation.state.value.conversationId);

  onMounted(() => {
    if (chatId.value) showChat(chatId.value);
    else conversation.startNew();
  });
}
