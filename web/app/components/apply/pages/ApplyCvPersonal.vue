<script setup lang="ts">
// The name, the line under it and the contact details: one block to choose, whatever the design makes of it.
defineProps<{ onDark?: boolean }>();
</script>

<template>
  <ApplyPageBlock :block="{ kind: 'personal' }" :label="APPLY_PERSONAL" :on-dark="onDark"><slot /></ApplyPageBlock>
</template>
