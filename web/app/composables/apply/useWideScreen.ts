/** Whether the screen is wide enough for a panel next to the page (Tailwind's `lg`); false until the page is in the browser. */
export function useWideScreen() {
  const isWide = ref(false);
  let query: MediaQueryList | null = null;
  const update = () => (isWide.value = query?.matches ?? false);

  onMounted(() => {
    query = window.matchMedia('(min-width: 64rem)');
    update();
    query.addEventListener('change', update);
  });
  onBeforeUnmount(() => query?.removeEventListener('change', update));

  return isWide;
}
