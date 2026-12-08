<script setup lang="ts">
import type { EmailAddress } from '#shared/types/email';

// Someone's photo, round (iOS EmailAvatar): your own PAVE photo when it is the address of your PAVE account or the iCloud
// address you connected; their PAVE photo when they use PAVE too (useEmailPhotos); otherwise their initials on a colour of
// their own, and a person without a name gets the person icon.
const props = withDefaults(defineProps<{ person: EmailAddress; size?: number }>(), { size: 36 });

const account = useAccount();
const email = useEmail();
const people = useEmailPhotos();

const isYou = computed(() => {
  const address = props.person.address.toLowerCase();
  return [account.state.value.email, email.state.value.account?.address].some((mine) => mine?.toLowerCase() === address);
});
const photo = computed(() => (isYou.value ? account.state.value.avatarUrl : people.photoOf(props.person.address)));
const hasFailed = ref(false);
watch(photo, () => (hasFailed.value = false));
const name = computed(() => (isYou.value ? account.state.value.fullName : null) ?? props.person.name ?? '');
const initials = computed(() =>
  name.value
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word].find((letter) => /\p{L}/u.test(letter)) ?? '')
    .join('')
    .toUpperCase(),
);

/**
 * Without a photo: a colour of its own per person, the same on iOS (EmailAvatar.colour), so a list of people is easy to
 * tell apart. Each is dark enough for white letters (contrast at least 4.5:1).
 */
const COLOURS = ['#B4532A', '#2F6DB5', '#2E7D5B', '#7B4FB8', '#B23A6E', '#8A6A0E', '#0E7A85', '#5B6573'];
const colour = computed(() => {
  let hash = 0;
  for (const byte of new TextEncoder().encode(props.person.address.toLowerCase())) hash = (hash * 31 + byte) >>> 0;
  return COLOURS[hash % COLOURS.length]!;
});

onMounted(() => {
  if (!account.state.value.email) account.load();
});
</script>

<template>
  <span
    aria-hidden="true"
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.38}px`, backgroundColor: photo && !hasFailed ? undefined : colour }"
  >
    <img v-if="photo && !hasFailed" :src="photo" alt="" class="size-full object-cover" @error="hasFailed = true" />
    <template v-else-if="initials">{{ initials }}</template>
    <PaveAssetIcon v-else name="IconUserSolid" :style="{ width: `${size * 0.46}px`, height: `${size * 0.46}px` }" />
  </span>
</template>
