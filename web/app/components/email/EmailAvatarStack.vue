<script setup lang="ts">
import type { EmailAddress } from '#shared/types/email';

// One photo for a conversation with one person; for several, two overlapping ones as in a group in Messages
// (iOS EmailAvatarStack).
const props = withDefaults(defineProps<{ people: EmailAddress[]; size?: number }>(), { size: 30 });
const small = computed(() => Math.round(props.size * 0.8));
</script>

<template>
  <EmailAvatar v-if="people.length === 1 && people[0]" :person="people[0]" :size="size" />
  <span v-else-if="people.length > 1" aria-hidden="true" class="relative block shrink-0" :style="{ width: `${size * 1.3}px`, height: `${size}px` }">
    <EmailAvatar :person="people[0]!" :size="small" class="absolute left-0 top-0" />
    <EmailAvatar :person="people[1]!" :size="small" class="absolute bottom-0 right-0 ring-2 ring-white" />
  </span>
</template>
