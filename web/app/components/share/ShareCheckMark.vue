<script setup lang="ts">
// The box of a checkbox (iOS PaveCheckbox), next to a visually hidden input that carries the state.
defineProps<{ isOn: boolean; small?: boolean; round?: boolean }>();
</script>

<template>
  <span
    :class="[
      isOn ? 'border-brand bg-brand text-white' : 'border-checkbox bg-white text-transparent',
      small ? 'size-4' : 'size-5',
      round ? 'rounded-full' : 'rounded-md',
    ]"
    class="flex shrink-0 items-center justify-center border-[1.5px]"
    aria-hidden="true"
  >
    <PaveAssetIcon name="IconCheck" :class="small ? 'size-2.5' : 'size-3'" />
  </span>
</template>
