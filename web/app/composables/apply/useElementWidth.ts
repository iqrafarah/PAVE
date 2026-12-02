import type { Ref } from 'vue';

/** The width of an element as it is laid out, kept up to date; 0 until it is on the page. */
export function useElementWidth(element: Readonly<Ref<HTMLElement | null>>) {
  const width = ref(0);
  let observer: ResizeObserver | null = null;

  onMounted(() => {
    observer = new ResizeObserver(([entry]) => {
      if (entry) width.value = entry.contentRect.width;
    });
    watch(
      element,
      (next, previous) => {
        if (previous) observer?.unobserve(previous);
        if (next) {
          width.value = next.clientWidth;
          observer?.observe(next);
        }
      },
      { immediate: true },
    );
  });
  onBeforeUnmount(() => observer?.disconnect());

  return width;
}
