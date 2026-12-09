/**
 * The places of the menu while a chat is open: the chat goes along to Kluis, Vacatures, Plan and the other pages it
 * sits on, and Ayla leads back to it. A locked chat only opens on its own page, so it stays there.
 */
export function useChatCarry() {
  const route = useRoute();
  const lock = useAylaChatLock();

  const chatId = computed(() => {
    const id = openChatIdOf(route);
    return id && !lock.isLocked(id) ? id : null;
  });

  function to(path: string) {
    return placeWithChat(path, route, chatId.value);
  }

  return { chatId, to };
}
