<script setup lang="ts">
// How many are unread, on the bell for Meldingen and on Berichten in the menu (iOS MainBellButton, MainSidebarRow):
// "9+" above nine, nothing at zero.
const props = defineProps<{
  count: number;
}>();

const label = computed(() => (props.count > 9 ? '9+' : String(props.count)));
</script>

<template>
  <span
    v-if="count > 0"
    class="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.625rem] font-bold leading-none text-white ring-[1.5px] ring-surface"
    aria-hidden="true"
  >
    {{ label }}
  </span>
</template>
