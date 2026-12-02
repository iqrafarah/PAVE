<script setup lang="ts">
import type { EmailAddress } from '#shared/types/email';

// Someone's photo, round (iOS EmailAvatar): your own PAVE photo when it is the address of your PAVE account or the iCloud
// address you connected; their PAVE photo when they use PAVE too (useEmailPhotos); otherwise their initials in PAVE's
// colours, and a person without a name gets the person icon.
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

onMounted(() => {
  if (!account.state.value.email) account.load();
});
</script>

<template>
  <span
    aria-hidden="true"
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-tint font-semibold text-brand"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.38}px` }"
  >
    <img v-if="photo && !hasFailed" :src="photo" alt="" class="size-full object-cover" @error="hasFailed = true" />
    <template v-else-if="initials">{{ initials }}</template>
    <PaveAssetIcon v-else name="IconUserSolid" :style="{ width: `${size * 0.46}px`, height: `${size * 0.46}px` }" />
  </span>
</template>
