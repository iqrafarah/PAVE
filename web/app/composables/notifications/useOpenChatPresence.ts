/**
 * The chat on screen (iOS keepsOpenChat): Ayla's answers in it make no notification, and one that came in anyway, such
 * as the answer to the first question of a new chat, is read at once, because you are looking at it. `chatId` gives
 * null when no chat is on screen.
 */
export function useOpenChatPresence(chatId: () => string | null) {
  const notifications = useNotifications();
  let release: (() => void) | null = null;

  watch(
    () => (import.meta.client ? chatId() : null),
    (id) => {
      release?.();
      release = id ? notifications.keepOpen(id) : null;
    },
    { immediate: true },
  );

  watch(
    () => {
      const id = import.meta.client ? chatId() : null;
      if (!id) return [];
      return notifications.state.value.notifications
        .filter((entry) => entry.conversationId === id && entry.isUnread && entry.deletedAt === null)
        .map((entry) => entry.id);
    },
    (ids) => {
      if (ids.length) notifications.markRead(ids);
    },
    { immediate: true },
  );

  onBeforeUnmount(() => release?.());
}
