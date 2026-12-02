/**
 * "Selecteren" in the chat list (iOS AylaChatList): the rows get a checkbox, and the bar under the list pins or deletes
 * the chosen chats in one go. Shared, because the rows are in several lists (Vastgezet, projects, Recent).
 */
export function useAylaChatSelection() {
  const isSelecting = useState('ayla-chat-selecting', () => false);
  const ids = useState<string[]>('ayla-chat-selection', () => []);

  /** Starts selecting, with the chat it was started from already chosen. */
  function start(id?: string) {
    isSelecting.value = true;
    ids.value = id ? [id] : [];
  }

  function toggle(id: string) {
    ids.value = ids.value.includes(id) ? ids.value.filter((chosen) => chosen !== id) : [...ids.value, id];
  }

  function stop() {
    isSelecting.value = false;
    ids.value = [];
  }

  return { isSelecting, ids, start, toggle, stop };
}
