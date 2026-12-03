<script setup lang="ts">
// Berichten › E-mailaccount, laid out as on iOS. Without an account it is EmailICloudSheet: "iCloud Mail koppelen", one
// card with the address and the app-specific password (which Apple requires for every app other than its own), and how
// to get that password under it. With an account it is EmailAccountsScreen: the account with Ontkoppelen, which
// e-mails you see, and what PAVE keeps.
const APPLE_SECURITY_URL = 'https://account.apple.com/account/manage/section/security';
/** The forwarding pages of Gmail and Outlook: PAVE only reads iCloud Mail, so other mail gets there this way. */
const GMAIL_FORWARDING_URL = 'https://mail.google.com/mail/u/0/#settings/fwdandpop';
const OUTLOOK_FORWARDING_URL = 'https://outlook.live.com/mail/0/options/mail/forwarding';
const forwardLinks = [
  { href: GMAIL_FORWARDING_URL, label: EMAIL_FORWARD_GMAIL },
  { href: OUTLOOK_FORWARDING_URL, label: EMAIL_FORWARD_OUTLOOK },
];
/** Apple's app-specific passwords are 16 letters, shown as xxxx-xxxx-xxxx-xxxx. */
const PASSWORD_LENGTH = 16;

const isOpen = defineModel<boolean>('open', { required: true });

const email = useEmail();
const marks = useEmailMarks();
const newAddress = ref('');
const otherProblem = ref<string | null>(null);
const otherAddresses = computed(() => marks.state.value.otherAddresses);
const address = ref('');
const password = ref('');
const isBusy = ref(false);
const problem = ref<string | null>(null);
const ids = { address: useId(), password: useId(), help: useId(), problem: useId(), other: useId(), otherProblem: useId() };
const disconnectRef = useTemplateRef<{ open: () => void }>('disconnectSheet');

const account = computed(() => email.state.value.account);
const domainProblem = computed(() => {
  const kind = addressProblem(address.value);
  if (kind === 'gmail') return EMAIL_NOT_ICLOUD_GMAIL;
  if (kind === 'outlook') return EMAIL_NOT_ICLOUD_OUTLOOK;
  return kind === 'other' ? EMAIL_NOT_ICLOUD : null;
});
const canConnect = computed(
  () =>
    /^[^@\s]+@[^@\s]+$/.test(address.value.trim()) &&
    password.value.replace(/[\s-]/g, '').length >= PASSWORD_LENGTH &&
    !domainProblem.value &&
    !isBusy.value,
);

watch(isOpen, (open) => {
  if (!open) return;
  address.value = '';
  password.value = '';
  problem.value = null;
});

async function connect() {
  if (!canConnect.value) return;
  isBusy.value = true;
  problem.value = null;
  const { error } = await email.connect(address.value, password.value);
  isBusy.value = false;
  if (error) {
    problem.value = error;
    return;
  }
  password.value = '';
  isOpen.value = false;
}

function addAddress() {
  otherProblem.value = marks.addOtherAddress(newAddress.value, account.value?.address ?? null);
  if (!otherProblem.value) newAddress.value = '';
}

async function disconnect() {
  isBusy.value = true;
  const { error } = await email.disconnect();
  isBusy.value = false;
  problem.value = error;
}

// As a grouped list on iOS: a small title above a white card, a caption under it.
const sectionTitle = 'px-1 text-[0.8125rem] font-normal text-subtle';
const card = 'overflow-hidden rounded-xl border border-card-line bg-white';
const caption = 'px-1 text-[0.8125rem] leading-relaxed text-subtle';
const field = 'h-12 w-full bg-transparent px-4 text-base text-heading outline-none placeholder:text-subtle focus:bg-surface aria-invalid:text-danger';
const primaryButton =
  'min-h-11 w-full rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60';
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="account ? EMAIL_ACCOUNT_TITLE : EMAIL_CONNECT_TITLE" width="narrow">
    <div class="flex flex-col gap-6 pb-2">
      <template v-if="account">
        <section class="flex flex-col gap-1.5">
          <h3 :class="sectionTitle">{{ EMAIL_CONNECTED }}</h3>
          <div :class="card" class="flex items-center gap-3 p-3.5">
            <NotificationKindIcon kind="email" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate text-base text-heading">{{ account.address }}</span>
              <span class="text-[0.8125rem] text-subtle">{{ EMAIL_PROVIDER }}</span>
            </span>
            <button
              type="button"
              class="shrink-0 rounded-lg px-2 py-1 text-[0.8125rem] font-medium text-danger hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
              :disabled="isBusy"
              @click="disconnectRef?.open()"
            >
              {{ EMAIL_DISCONNECT }}
            </button>
          </div>
        </section>

        <section class="flex flex-col gap-1.5">
          <h3 :class="sectionTitle">{{ EMAIL_WHICH_TITLE }}</h3>
          <p :class="caption">{{ EMAIL_WHICH_MESSAGE }}</p>
        </section>

        <section class="flex flex-col gap-1.5">
          <h3 :class="sectionTitle">{{ EMAIL_OTHER_TITLE }}</h3>
          <div :class="card" class="divide-y divide-card-line">
            <div v-for="other in otherAddresses" :key="other" class="flex items-center gap-3 px-4 py-3">
              <span class="min-w-0 flex-1 truncate text-base text-heading">{{ other }}</span>
              <button
                type="button"
                class="shrink-0 rounded-lg px-2 py-1 text-[0.8125rem] font-medium text-danger hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
                @click="marks.removeOtherAddress(other)"
              >
                {{ EMAIL_OTHER_REMOVE }}
              </button>
            </div>
            <form v-if="otherAddresses.length < EMAIL_MAX_OTHER_ADDRESSES" class="flex items-center gap-2 pr-3" @submit.prevent="addAddress">
              <label :for="ids.other" class="sr-only">{{ EMAIL_OTHER_LABEL }}</label>
              <input
                :id="ids.other"
                v-model="newAddress"
                type="email"
                autocomplete="off"
                inputmode="email"
                placeholder="naam@gmail.com"
                :aria-invalid="Boolean(otherProblem)"
                :aria-describedby="otherProblem ? ids.otherProblem : undefined"
                :class="field"
                class="min-w-0 flex-1"
              />
              <button
                type="submit"
                class="shrink-0 rounded-lg px-2 py-1 text-[0.8125rem] font-medium text-brand hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                :disabled="!newAddress.trim()"
              >
                {{ EMAIL_OTHER_ADD }}
              </button>
            </form>
          </div>
          <p v-if="otherProblem" :id="ids.otherProblem" class="px-1 text-[0.8125rem] text-danger">{{ otherProblem }}</p>
          <p :class="caption">{{ EMAIL_OTHER_HELP }}</p>
        </section>

        <div :class="card" class="flex items-start gap-3 p-3.5">
          <PaveAssetIcon name="IconShieldCheckSolid" class="mt-0.5 size-5 shrink-0 text-brand" />
          <p class="text-[0.8125rem] leading-relaxed text-subtle">{{ EMAIL_PRIVACY }}</p>
        </div>
      </template>

      <form v-else id="email-connect" class="flex flex-col gap-1.5" @submit.prevent="connect">
        <h3 :class="sectionTitle">{{ EMAIL_CONNECT_HEADER }}</h3>
        <div :class="card" class="divide-y divide-card-line">
          <label :for="ids.address" class="sr-only">{{ EMAIL_ADDRESS }}</label>
          <input
            :id="ids.address"
            v-model="address"
            type="email"
            autocomplete="email"
            inputmode="email"
            placeholder="naam@icloud.com"
            :aria-invalid="Boolean(domainProblem)"
            :aria-describedby="domainProblem ? ids.problem : undefined"
            :class="field"
          />
          <label :for="ids.password" class="sr-only">{{ EMAIL_PASSWORD }}</label>
          <input
            :id="ids.password"
            v-model="password"
            type="password"
            autocomplete="off"
            placeholder="xxxx-xxxx-xxxx-xxxx"
            :aria-describedby="ids.help"
            :class="field"
          />
        </div>
        <p v-if="domainProblem" :id="ids.problem" class="px-1 text-[0.8125rem] text-danger">{{ domainProblem }}</p>
        <div :id="ids.help" class="flex flex-col items-start gap-2 pt-1">
          <p :class="caption">{{ EMAIL_PASSWORD_HELP }}</p>
          <a
            :href="APPLE_SECURITY_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="px-1 text-[0.8125rem] font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            {{ EMAIL_APPLE_LINK }}
          </a>
        </div>
      </form>

      <section class="flex flex-col gap-1.5">
        <h3 :class="sectionTitle">{{ EMAIL_FORWARD_TITLE }}</h3>
        <div class="flex flex-col items-start gap-2">
          <p :class="caption">{{ EMAIL_FORWARD_HELP }}</p>
          <a
            v-for="link in forwardLinks"
            :key="link.href"
            :href="link.href"
            target="_blank"
            rel="noopener noreferrer"
            class="px-1 text-[0.8125rem] font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            {{ link.label }}
          </a>
        </div>
      </section>

      <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
    </div>

    <template v-if="!account" #footer>
      <button type="submit" form="email-connect" :class="primaryButton" :disabled="!canConnect">
        {{ isBusy ? EMAIL_CONNECTING : EMAIL_CONNECT }}
      </button>
    </template>
  </VaultSheet>

  <LayoutConfirmSheet
    ref="disconnectSheet"
    :title="EMAIL_DISCONNECT_TITLE"
    :message="EMAIL_DISCONNECT_MESSAGE"
    :confirm-label="EMAIL_DISCONNECT"
    @confirm="disconnect"
  />
</template>
