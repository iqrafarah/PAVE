<script setup lang="ts">
import type { VaultItem } from '~/types/vault';

// "Wat betekent dit?" (iOS VaultStatusInfo): the status of a piece of evidence as a button with a small (i). A click
// opens what it means, the three steps every piece of evidence goes through with where this one stands, and
// "Laten verifiëren" when that is the next step. On a small screen it starts under the logo, so it fits the window.
const props = defineProps<{
  item: VaultItem;
}>();

const emit = defineEmits<{
  request: [];
}>();

type Step = 'added' | 'checking' | 'done';
const STEPS: Step[] = ['added', 'checking', 'done'];

const isOpen = ref(false);
const rootRef = useTemplateRef<HTMLDivElement>('root');
const toggleRef = useTemplateRef<HTMLButtonElement>('toggle');
const panelId = useId();

const isAwaiting = computed(() => isAwaitingReview(props.item));
const isRejected = computed(() => props.item.status === 'rejected');
const current = computed(() => {
  if (props.item.status === 'verified' || isRejected.value) return 2;
  return isAwaiting.value ? 1 : 0;
});
const statusTitle = computed(() => (isAwaiting.value ? VAULT_STATUS_AWAITING_TITLE : VAULT_STATUS_TITLES[props.item.status]));
const explanation = computed(() =>
  isAwaiting.value ? awaitingReviewExplanation(props.item.lastRequest?.organisationName) : VAULT_STATUS_EXPLANATIONS[props.item.status],
);
const rows = computed(() =>
  STEPS.map((step, index) => ({
    step,
    isReached: index <= current.value,
    isCurrent: index === current.value,
    isPassed: index < current.value,
    isRejected: step === 'done' && isRejected.value,
    title:
      step === 'added'
        ? VAULT_STATUS_TITLES.toVerify
        : step === 'checking'
          ? VAULT_STATUS_AWAITING_TITLE
          : VAULT_STATUS_TITLES[isRejected.value ? 'rejected' : 'verified'],
    detail:
      step === 'added'
        ? VAULT_STATUS_STEP_ADDED
        : step === 'checking'
          ? VAULT_STATUS_STEP_CHECKING
          : isRejected.value
            ? VAULT_STATUS_STEP_REJECTED
            : VAULT_STATUS_STEP_VERIFIED,
  })),
);

function close(isReturningFocus: boolean) {
  isOpen.value = false;
  if (isReturningFocus) toggleRef.value?.focus();
}

// Escape closes only this explanation, not the window it is in.
function handleKeydown(event: KeyboardEvent) {
  if (!isOpen.value || event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  close(true);
}

function handlePointerDown(event: PointerEvent) {
  if (isOpen.value && !rootRef.value?.contains(event.target as Node)) isOpen.value = false;
}

function request() {
  close(false);
  emit('request');
}

onMounted(() => document.addEventListener('pointerdown', handlePointerDown));
onBeforeUnmount(() => document.removeEventListener('pointerdown', handlePointerDown));
watch(
  () => props.item.id,
  () => (isOpen.value = false),
);
</script>

<template>
  <div ref="root" class="relative" @keydown="handleKeydown">
    <button
      ref="toggle"
      type="button"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? panelId : undefined"
      :aria-label="VAULT_STATUS_INFO_LABEL(statusTitle)"
      :title="VAULT_STATUS_INFO_HINT"
      class="flex min-h-8 items-center gap-1.5 rounded-lg py-1 pr-1.5 text-subtle hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      @click="isOpen = !isOpen"
    >
      <VaultStatusBadge :status="item.status" :is-awaiting="isAwaiting" />
      <VaultIcon src="/images/vault/icons/InformationCircle.svg" class="size-4.5" />
    </button>

    <div
      v-if="isOpen"
      :id="panelId"
      role="group"
      :aria-label="statusTitle"
      class="absolute left-0 top-full z-30 mt-2 flex w-80 flex-col gap-4 rounded-2xl border border-card-line bg-white p-5 shadow-modal max-sm:-left-17.5 max-sm:w-[calc(100vw-4.5rem)]"
    >
      <div class="flex flex-col items-start gap-1.5">
        <VaultStatusBadge :status="item.status" :is-awaiting="isAwaiting" />
        <p class="text-sm font-medium text-heading">{{ explanation }}</p>
      </div>

      <ol :aria-label="VAULT_STATUS_STEPS_TITLE" class="flex flex-col">
        <li v-for="(row, index) in rows" :key="row.step" :aria-current="row.isCurrent ? 'step' : undefined" class="flex gap-3">
          <span class="flex flex-col items-center" aria-hidden="true">
            <span
              class="flex size-5.5 shrink-0 items-center justify-center rounded-full text-white"
              :class="row.isReached ? (row.isRejected ? 'bg-status-rejected' : 'bg-brand') : 'border-[1.5px] border-field-line bg-white'"
            >
              <span v-if="row.isReached && row.isCurrent && row.step !== 'done'" class="size-2 rounded-full bg-white" />
              <LayoutPaveIcon v-else-if="row.isReached" :name="row.isRejected ? 'xMark' : 'check'" class="size-3" />
            </span>
            <span v-if="index < rows.length - 1" class="min-h-4.5 w-0.5 flex-1" :class="row.isPassed ? 'bg-brand' : 'bg-field-line'" />
          </span>
          <span class="flex flex-col gap-0.5" :class="index < rows.length - 1 ? 'pb-3' : ''">
            <span class="text-sm font-semibold" :class="row.isReached ? 'text-heading' : 'text-subtle'">{{ row.title }}</span>
            <span class="text-xs/normal text-subtle">{{ row.detail }}</span>
            <span class="sr-only">
              {{ row.isCurrent ? VAULT_STATUS_STEP_STATES.current : row.isReached ? VAULT_STATUS_STEP_STATES.done : VAULT_STATUS_STEP_STATES.todo }}
            </span>
          </span>
        </li>
      </ol>

      <button
        v-if="canRequestConfirmation(item)"
        type="button"
        class="flex min-h-11 w-full items-center justify-center rounded-full bg-brand px-4 text-[0.9375rem] font-semibold text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        @click="request"
      >
        {{ isRejected ? VAULT_REQUEST_AGAIN_ACTION : VAULT_REQUEST_ACTION }}
      </button>
    </div>
  </div>
</template>
