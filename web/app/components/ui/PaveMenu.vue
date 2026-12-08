<script setup lang="ts">
import type { PaveMenuItem } from '~/types/menu';

// A small menu as iOS shows behind a button (the … of a conversation or a list, the + of a reply field, Ayla's mark): a list of
// actions with their icon, in sections. Arrow keys move, Escape closes, a click outside closes.
const props = defineProps<{
  items: PaveMenuItem[];
  label: string;
  /** Opens upwards, for a button at the bottom of the screen. */
  opensUp?: boolean;
  /** Against the left edge of the button instead of the right. */
  alignsLeft?: boolean;
}>();

const emit = defineEmits<{ select: [id: string] }>();

const isOpen = ref(false);
const menuId = useId();
const rootRef = useTemplateRef<HTMLElement>('root');
const listRef = useTemplateRef<HTMLElement>('list');
const toggleRef = useTemplateRef<HTMLButtonElement>('toggle');

function menuButtons() {
  return Array.from(listRef.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? []);
}

/** The button or the list: the list floats over the page, outside the root, so a panel that clips never cuts it off. */
function holds(node: Node | null) {
  return Boolean(node && (rootRef.value?.contains(node) || listRef.value?.contains(node)));
}

const ROW_HEIGHT = 40;
const position = ref<Record<string, string>>({});

/** Placed against the button on the screen itself; it opens upwards when there is no room below (or when asked). */
function place() {
  const rect = toggleRef.value?.getBoundingClientRect();
  if (!rect) return;
  const height = props.items.length * ROW_HEIGHT + 24;
  const up = props.opensUp ? rect.top > height : rect.bottom + height > window.innerHeight && rect.top > height;
  const vertical = up ? { bottom: `${window.innerHeight - rect.top + 6}px` } : { top: `${rect.bottom + 6}px` };
  const horizontal = props.alignsLeft ? { left: `${rect.left}px` } : { right: `${window.innerWidth - rect.right}px` };
  position.value = { position: 'fixed', ...vertical, ...horizontal };
}

function closeOnScroll(event: Event) {
  if (holds(event.target as Node)) return;
  isOpen.value = false;
}

/**
 * Where the list floats: the body, or the open <dialog> the button is in. A modal dialog lies above everything else on
 * the page (the browser's top layer), so a list in the body would open behind it, unseen.
 */
const target = ref<string | HTMLElement>('body');

async function open() {
  target.value = toggleRef.value?.closest('dialog') ?? 'body';
  place();
  isOpen.value = true;
  await nextTick();
  menuButtons()[0]?.focus();
}

function close(returnFocus: boolean) {
  isOpen.value = false;
  if (returnFocus) toggleRef.value?.focus();
}

watch(isOpen, (isShown) => {
  const method = isShown ? 'addEventListener' : 'removeEventListener';
  window[method]('scroll', closeOnScroll, true);
  window[method]('resize', closeOnScroll);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', closeOnScroll, true);
  window.removeEventListener('resize', closeOnScroll);
});

function choose(id: string) {
  close(true);
  emit('select', id);
}

function handleKeydown(event: KeyboardEvent) {
  if (!isOpen.value) return;
  const list = menuButtons();
  const index = list.findIndex((item) => item === document.activeElement);
  if (event.key === 'Escape') close(true);
  else if (event.key === 'ArrowDown') list[(index + 1) % list.length]?.focus();
  else if (event.key === 'ArrowUp') list[(index - 1 + list.length) % list.length]?.focus();
  else return;
  event.preventDefault();
  event.stopPropagation();
}

function handleFocusOut(event: FocusEvent) {
  if (holds(event.relatedTarget as Node | null)) return;
  isOpen.value = false;
}

defineExpose({ open });
watch(
  () => props.items.length,
  () => {
    if (!props.items.length) isOpen.value = false;
  },
);
</script>

<template>
  <div ref="root" class="w-max" @keydown="handleKeydown" @focusout="handleFocusOut">
    <button
      ref="toggle"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? menuId : undefined"
      :aria-label="label"
      :title="label"
      class="flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-brand"
      @click="isOpen ? close(false) : open()"
    >
      <slot />
    </button>
    <Teleport :to="target">
      <Transition name="motion-toast">
      <ul
        v-if="isOpen"
        :id="menuId"
        ref="list"
        role="menu"
        tabindex="-1"
        :aria-label="label"
        :style="position"
        class="z-50 w-max min-w-56 max-w-80 rounded-2xl border border-card-line bg-white p-1.5 shadow-lg outline-none"
        @keydown="handleKeydown"
        @focusout="handleFocusOut"
      >
        <li v-for="item in items" :key="item.id" role="none" :class="item.startsSection ? 'mt-1.5 border-t border-card-line pt-1.5' : ''">
          <button
            type="button"
            role="menuitem"
            :disabled="item.isDisabled"
            :class="item.isDanger ? 'text-danger' : 'text-heading'"
            class="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-surface focus-visible:bg-surface focus-visible:outline-none disabled:text-subtle disabled:hover:bg-transparent"
            @click="choose(item.id)"
          >
            <PaveAssetIcon v-if="item.icon" :name="item.icon" :class="item.isDanger ? 'text-danger' : 'text-brand'" class="size-4 shrink-0" />
            <span class="flex-1">{{ item.label }}</span>
          </button>
        </li>
      </ul>
      </Transition>
    </Teleport>
  </div>
</template>
