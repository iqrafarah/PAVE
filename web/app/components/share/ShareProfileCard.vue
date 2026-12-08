<script setup lang="ts">
// iOS ShareProfileCard: who you are as others will see you, how much of your evidence is verified, and Snel delen:
// a QR code or link in one step, for anyone. On a wide screen Snel delen sits beside your name.
defineProps<{ canShare: boolean }>();

defineEmits<{ quickShare: [] }>();

const account = useAccount();
const vault = useVault();

const name = computed(() => account.state.value.fullName ?? account.state.value.preferredName ?? '');
const diploma = computed(() => newestDiploma(vault.state.value.items));
const verified = computed(() => vault.state.value.items.filter((item) => item.status === 'verified').length);
</script>

<template>
  <section class="flex flex-col gap-4 rounded-2xl border border-card-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex min-w-0 items-center gap-3.5">
      <SettingsAccountBadge :name="name" :avatar-url="account.state.value.avatarUrl" size="large" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <p class="font-heading text-xl font-semibold text-heading">{{ name || SHARE_YOU }}</p>
        <p v-if="diploma" class="line-clamp-2 text-sm font-medium text-subtle">{{ SHARE_STUDENT(diploma.title) }}</p>
        <p v-if="vault.state.value.status === 'ready'" class="text-xs font-medium text-brand">
          {{ SHARE_EVIDENCE_COUNT(vault.state.value.items.length, verified) }}
        </p>
      </div>
    </div>
    <button
      type="button"
      :disabled="!canShare"
      class="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-tint px-5 text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
      @click="$emit('quickShare')"
    >
      <PaveAssetIcon name="IconQrcode" class="size-4.5" />
      {{ SHARE_QUICK }}
    </button>
  </section>
</template>
