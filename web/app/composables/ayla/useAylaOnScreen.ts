interface OnScreen {
  // The piece of evidence, the folder and the plan that are open on the page beside the chat.
  itemId: string | null;
  folderId: string | null;
  planId: string | null;
}

/**
 * What is open on the page Ayla's chat sits on, kept by the page itself. The app uses it for "dit" and "deze": Ayla
 * hears that something is open, and what she does with "dit" is done to what is open here. A title from the vault
 * only reaches her when she may look.
 */
export function useAylaOnScreen() {
  const onScreen = useState<OnScreen>('ayla-on-screen', () => ({ itemId: null, folderId: null, planId: null }));

  function show(part: Partial<OnScreen>) {
    onScreen.value = { ...onScreen.value, ...part };
  }

  return { onScreen, show };
}
