<script setup lang="ts">
// The square tick before a row while selecting, as in the chat list (AylaChatRow). Only a picture: the row is the control.
defineProps<{ isOn: boolean }>();
</script>

<template>
  <span
    :class="isOn ? 'border-brand bg-brand text-white' : 'border-step-todo bg-white text-transparent'"
    class="flex size-5 shrink-0 items-center justify-center rounded-[0.3125rem] border-[1.5px]"
    aria-hidden="true"
  >
    <PaveAssetIcon name="IconCheck" class="size-3.5" />
  </span>
</template>
