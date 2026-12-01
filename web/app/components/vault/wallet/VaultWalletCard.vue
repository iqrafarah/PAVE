<script setup lang="ts">
import type { VaultWalletCredential } from '~/types/vault';

// One credential from the demo wallet, drawn as the card it becomes in the vault (iOS VaultWalletCard): the band in the
// colour of its kind with the issuer's avatar, the title, where and when, and its skills. Choosing it shows the outline
// and the tick. While it is checked, the badge in the band runs from "Controleren" to "Geverifieerd".
const props = defineProps<{
  credential: VaultWalletCredential;
  // Choosing: whether it is chosen. Left out while it is checked.
  isSelected?: boolean;
  // Being checked: how many of the checks are done. Null while choosing.
  checksDone?: number | null;
}>();

const emit = defineEmits<{
  toggle: [];
}>();

const isChecking = computed(() => props.checksDone !== null && props.checksDone !== undefined);
const isVerified = computed(() => (props.checksDone ?? 0) >= VAULT_WALLET_CHECKS.length);
const logoUrl = computed(() => (props.credential.logo ? `data:${props.credential.logo.mimeType};base64,${props.credential.logo.data}` : null));
const logoTint = useImageTint(() => logoUrl.value);
const band = computed(() => logoTint.value ?? `var(--color-${CATEGORY_TINTS[props.credential.category].replace('bg-', '')})`);
const where = computed(() => [props.credential.issuer, props.credential.place].filter(Boolean).join(', '));
const when = computed(() => itemPeriod(props.credential));
const state = computed(() => {
  if (props.credential.imported) return VAULT_WALLET_IN_VAULT;
  if (isChecking.value) return isVerified.value ? VAULT_STATUS_TITLES.verified : VAULT_WALLET_CHECKS[props.checksDone ?? 0];
  return props.isSelected ? VAULT_WALLET_CHOSEN : VAULT_WALLET_NOT_CHOSEN;
});
</script>

<template>
  <component
    :is="isChecking ? 'div' : 'button'"
    :type="isChecking ? undefined : 'button'"
    :disabled="isChecking ? undefined : credential.imported"
    :aria-pressed="isChecking || credential.imported ? undefined : Boolean(isSelected)"
    :class="[
      isSelected && !isChecking ? 'border-brand outline-1 outline-brand' : 'border-card-line',
      credential.imported ? 'opacity-55' : '',
      isChecking ? '' : 'hover:shadow-[0_2px_10px_rgb(0_0_0/0.07)] disabled:hover:shadow-none',
    ]"
    class="relative flex w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    @click="isChecking ? undefined : emit('toggle')"
  >
    <span :style="{ background: band }" class="relative h-13 w-full shrink-0" aria-hidden="true" />

    <span class="absolute right-2.5 top-2.5">
      <VaultStatusBadge v-if="credential.imported || isVerified" status="verified" class="motion-safe:animate-[wallet-pop_0.45s_cubic-bezier(0.34,1.56,0.64,1)]" />
      <span
        v-else-if="isChecking"
        class="inline-flex h-6 items-center gap-1 rounded-md bg-status-pending-surface pl-0.75 pr-1.25 text-xs font-medium text-status-pending"
      >
        <VaultIcon src="/images/vault/icons/ArrowPath.svg" class="size-4 motion-safe:animate-spin" />
        {{ VAULT_WALLET_CHECKING_BADGE }}
      </span>
      <span
        v-else
        :class="isSelected ? 'border-brand bg-brand text-white' : 'border-step-todo bg-white text-transparent'"
        class="flex size-6 items-center justify-center rounded-md border-[1.5px]"
        aria-hidden="true"
      >
        <LayoutPaveIcon name="check" class="size-4" />
      </span>
    </span>

    <span
      class="absolute left-3.5 top-7 flex size-12 items-center justify-center overflow-hidden rounded-full border border-card-border bg-white text-brand"
      aria-hidden="true"
    >
      <img v-if="logoUrl" :src="logoUrl" alt="" class="size-full object-cover" />
      <VaultIcon v-else :src="CATEGORY_FOLDER_ICONS[credential.category]" class="size-5.5" />
    </span>

    <span class="flex flex-1 flex-col gap-1.5 px-3.5 pb-3.5 pt-8">
      <span class="text-xs font-medium text-subtle">{{ credential.format }}</span>
      <span translate="no" class="line-clamp-2 text-[0.9375rem]/snug font-semibold text-heading">{{ credential.title }}</span>
      <span class="flex items-start gap-2 text-[0.8125rem] font-medium text-heading">
        <VaultIcon src="/images/vault/building.svg" class="mt-px size-4.5 text-brand" />
        <span translate="no" class="line-clamp-1">{{ where }}</span>
      </span>
      <span v-if="when" class="flex items-center gap-2 text-[0.8125rem] font-medium text-heading">
        <VaultIcon src="/images/vault/calendar.svg" class="size-4.5 text-brand" />
        {{ when }}
      </span>
      <!-- The check that runs now, with the three as small steps. -->
      <span v-if="isChecking && !isVerified" class="mt-auto flex min-h-6 items-center gap-2 pt-1" aria-hidden="true">
        <span class="flex gap-0.75">
          <span
            v-for="(check, index) in VAULT_WALLET_CHECKS"
            :key="check"
            :class="index < (checksDone ?? 0) ? 'bg-brand' : 'bg-field-line'"
            class="h-1 w-3.5 rounded-full transition-colors"
          />
        </span>
        <span class="text-xs font-medium text-subtle">{{ VAULT_WALLET_CHECKS[checksDone ?? 0] }}</span>
      </span>
      <span v-else-if="credential.skills.length" class="mt-auto flex min-w-0 gap-1.5 pt-1">
        <VaultSkillChip v-for="skill in credential.skills.slice(0, 2)" :key="skill" :text="skill" />
        <VaultSkillChip v-if="credential.skills.length > 2" :text="`+${credential.skills.length - 2}`" :label="VAULT_MORE_SKILLS(credential.skills.length - 2)" />
      </span>
    </span>
    <span class="sr-only">{{ state }}</span>
  </component>
</template>

<style scoped>
@keyframes wallet-pop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
