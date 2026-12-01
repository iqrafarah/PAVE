<script setup lang="ts">
import type { VaultWalletCredential, VaultWalletPhase } from '~/types/vault';

// "Haal bewijs uit je wallet" (demo for Npuls, iOS VaultWalletFlow and VaultWalletModel) as its own way through "Bewijs
// toevoegen", with the same header, steps and buttons: choose cards from the made-up wallet, see each one checked and
// turn "Geverifieerd", then say whether Ayla may use them. The check is played, not real; the screens say so.
const props = defineProps<{
  titleId: string;
  // The folder "Bewijs toevoegen" was opened from; what comes in goes there too.
  folderId: string | null;
}>();

const emit = defineEmits<{
  back: [];
  close: [];
  done: [];
}>();

// While the cards are checked the window cannot be closed: the items are being made.
const isBusy = defineModel<boolean>('busy', { default: false });
// The last step is the small window of "Bewijs toegevoegd".
const isFinished = defineModel<boolean>('finished', { default: false });

// How long one check takes on screen (iOS checkDuration).
const CHECK_MS = 420;
const PHASES: VaultWalletPhase[] = ['choose', 'checking', 'done'];

const wallet = useVaultWallet();
const vault = useVault();
const contentRef = useTemplateRef<HTMLDivElement>('content');

const status = ref<'loading' | 'ready' | 'failed'>('loading');
const loadProblem = ref<string | null>(null);
const phase = ref<VaultWalletPhase>('choose');
const credentials = ref<VaultWalletCredential[]>([]);
const selected = ref<string[]>([]);
const checked = ref<Record<string, number>>({});
const itemIds = ref<string[]>([]);
const allowsAyla = ref(false);
const problem = ref<string | null>(null);
const isFinishing = ref(false);
const announcement = ref('');

const available = computed(() => credentials.value.filter((credential) => !credential.imported));
const chosen = computed(() => credentials.value.filter((credential) => selected.value.includes(credential.id)));
const phaseIndex = computed(() => PHASES.indexOf(phase.value));

async function load() {
  status.value = 'loading';
  loadProblem.value = null;
  try {
    credentials.value = await wallet.credentials();
    status.value = 'ready';
  } catch (error) {
    loadProblem.value = error instanceof VaultSaveError ? error.message : VAULT_WALLET_FAILED;
    status.value = 'failed';
  }
}

function toggle(credential: VaultWalletCredential) {
  if (credential.imported || phase.value !== 'choose') return;
  selected.value = selected.value.includes(credential.id)
    ? selected.value.filter((id) => id !== credential.id)
    : [...selected.value, credential.id];
}

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Goes to the check: each chosen card is checked in turn while the server puts them in the vault, and when both are
 * done the last step opens. When it does not work, you are back at choosing, with your choice.
 */
async function start() {
  const cards = chosen.value;
  if (!cards.length || phase.value !== 'choose') return;
  problem.value = null;
  checked.value = {};
  phase.value = 'checking';
  isBusy.value = true;
  const saving = wallet.importCredentials(cards, props.folderId).then(
    (ids) => ({ ids }),
    () => null,
  );
  for (const credential of cards) {
    for (let done = 1; done <= VAULT_WALLET_CHECKS.length; done += 1) {
      await wait(CHECK_MS);
      checked.value = { ...checked.value, [credential.id]: done };
    }
  }
  const saved = await saving;
  isBusy.value = false;
  if (saved?.ids.length) {
    itemIds.value = saved.ids;
    phase.value = 'done';
  } else {
    problem.value = VAULT_WALLET_IMPORT_FAILED;
    checked.value = {};
    phase.value = 'choose';
  }
}

/** The last step: Ayla gets the use of the new items only when you switched it on. */
async function finish() {
  if (phase.value !== 'done' || isFinishing.value) return;
  isFinishing.value = true;
  if (allowsAyla.value) {
    try {
      for (const itemId of itemIds.value) await vault.setAylaAllowed(itemId, true);
    } catch {
      problem.value = VAULT_CONSENT_FAILED;
      isFinishing.value = false;
      return;
    }
    await vault.load();
  }
  isFinishing.value = false;
  emit('done');
}

watch(phase, async (now) => {
  isFinished.value = now === 'done';
  announcement.value = VAULT_WALLET_STEP_ANNOUNCEMENT(PHASES.indexOf(now));
  await nextTick();
  contentRef.value?.scrollTo({ top: 0 });
  contentRef.value?.focus({ preventScroll: true });
});

onMounted(load);
onBeforeUnmount(() => (isBusy.value = false));
</script>

<template>
  <VaultAddDone
    v-if="phase === 'done'"
    v-model:allows-ayla="allowsAyla"
    :title-id="titleId"
    :is-saving="isFinishing"
    :has-file="false"
    :problem="problem"
    :title="VAULT_WALLET_DONE_TITLE"
    :message="`${VAULT_WALLET_ADDED(itemIds.length)} ${VAULT_WALLET_DEMO_MESSAGE}`"
    :consent-title="VAULT_WALLET_CONSENT(itemIds.length)"
    :finish-label="VAULT_WALLET_FINISH"
    @finish="finish"
  />

  <div v-else class="flex max-h-[calc(100dvh-2rem)] flex-col">
    <div class="flex items-center justify-between gap-4 px-9 pt-8 max-sm:px-5">
      <div class="flex min-w-0 flex-wrap items-center gap-2.5">
        <h2 :id="titleId" class="font-heading text-2xl font-semibold text-heading">{{ VAULT_WALLET_TITLE }}</h2>
        <span class="rounded-md bg-tint px-1.75 py-0.5 text-xs font-medium text-brand" :title="VAULT_WALLET_DEMO_MESSAGE">
          {{ VAULT_WALLET_DEMO }}<span class="sr-only">: {{ VAULT_WALLET_DEMO_MESSAGE }}</span>
        </span>
      </div>
      <button
        type="button"
        :disabled="phase === 'checking'"
        :aria-label="VAULT_ADD_CLOSE"
        :title="VAULT_ADD_CLOSE"
        class="-mr-2 flex size-9 shrink-0 items-center justify-center rounded-field hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-40"
        @click="emit('close')"
      >
        <VaultIcon src="/images/vault/close.svg" :width="13.6909" :height="13.6909" class="text-brand" />
      </button>
    </div>

    <VaultAddSteps class="mx-9 mt-6 max-sm:mx-5" :current="phaseIndex" :steps="VAULT_WALLET_STEPS" :label="VAULT_WALLET_TITLE" />

    <div
      ref="content"
      tabindex="-1"
      :aria-label="`${VAULT_WALLET_STEPS[phaseIndex]} (${phaseIndex + 1}/${VAULT_WALLET_STEPS.length})`"
      class="min-h-0 flex-1 overflow-y-auto px-9 pb-1 pt-6 focus:outline-none max-sm:px-5"
    >
      <template v-if="phase === 'choose'">
        <div v-if="status === 'loading'" role="status" class="grid gap-3 sm:grid-cols-2">
          <span class="sr-only">{{ VAULT_WALLET_LOADING }}</span>
          <span v-for="index in 4" :key="index" class="h-44 rounded-2xl bg-tile motion-safe:animate-pulse" aria-hidden="true" />
        </div>
        <div v-else-if="status === 'failed'" class="flex flex-col items-start gap-4">
          <p role="alert" class="w-full rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ loadProblem }}</p>
          <button
            type="button"
            class="min-h-10 rounded-field bg-field-line px-4 text-base font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            @click="load"
          >
            {{ VAULT_WALLET_RETRY }}
          </button>
        </div>
        <div v-else class="flex flex-col gap-3">
          <p class="text-sm font-medium text-subtle">{{ available.length ? VAULT_WALLET_INTRO : VAULT_WALLET_ALL_IN_VAULT }}</p>
          <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
          <ul class="grid gap-3 sm:grid-cols-2">
            <li v-for="credential in credentials" :key="credential.id" class="flex">
              <VaultWalletCard :credential="credential" :is-selected="selected.includes(credential.id)" @toggle="toggle(credential)" />
            </li>
          </ul>
          <p class="mt-1 flex items-start gap-2 text-xs/normal font-medium text-subtle">
            <VaultIcon src="/images/vault/icons/InformationCircle.svg" class="mt-px size-4" />
            {{ VAULT_WALLET_DEMO_MESSAGE }}
          </p>
        </div>
      </template>

      <div v-else class="flex flex-col gap-3">
        <p class="text-sm font-medium text-subtle">{{ VAULT_WALLET_CHECKING_INTRO }}</p>
        <ul class="grid gap-3 sm:grid-cols-2">
          <li v-for="credential in chosen" :key="credential.id" class="flex">
            <VaultWalletCard :credential="credential" :checks-done="checked[credential.id] ?? 0" />
          </li>
        </ul>
        <p class="mt-1 flex items-start gap-2 text-xs/normal font-medium text-subtle">
          <VaultIcon src="/images/vault/icons/InformationCircle.svg" class="mt-px size-4" />
          {{ VAULT_WALLET_DEMO_MESSAGE }}
        </p>
      </div>
    </div>

    <div class="flex justify-end gap-2.5 px-9 pb-8 pt-6 max-sm:px-5">
      <template v-if="phase === 'choose'">
        <button
          type="button"
          class="min-h-10 min-w-25.75 rounded-field bg-field-line px-4 text-base font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="emit('back')"
        >
          {{ VAULT_ADD_BACK }}
        </button>
        <button
          v-if="status === 'ready' && available.length"
          type="button"
          :disabled="!selected.length"
          class="min-h-10 min-w-28.5 rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
          @click="start"
        >
          {{ selected.length ? VAULT_WALLET_ADD(selected.length) : VAULT_WALLET_CHOOSE_FIRST }}
        </button>
      </template>
      <button
        v-else
        type="button"
        disabled
        aria-busy="true"
        class="min-h-10 min-w-28.5 cursor-not-allowed rounded-field bg-brand px-4 text-base font-medium text-white opacity-60"
      >
        {{ VAULT_WALLET_CHECKING }}
      </button>
    </div>
    <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>
  </div>
</template>
