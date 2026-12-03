<script setup lang="ts">
import type { EmailMessage } from '#shared/types/email';
import type { PaveMenuItem } from '~/types/menu';

// "Nieuw bericht" (iOS EmailComposeSheet): the first e-mail to someone. The people you wrote to before are suggested in
// "Aan". After sending, the conversation opens in Berichten like any other. "Doorsturen" opens it too, with the
// forwarded message or conversation under your note and its files along, as Mail writes a forward.
const isOpen = defineModel<boolean>('open', { required: true });

const props = defineProps<{
  // A mail Ayla wrote (writeMail): it opens filled in, and you read, change and send it yourself.
  prefill?: { to: string; subject: string; text: string } | null;
  /** Doorsturen: one message, or a whole conversation from the … menu. */
  forwarding?: EmailMessage[] | null;
}>();

const emit = defineEmits<{
  sent: [threadId: string | null];
}>();

const email = useEmail();
const to = ref('');
const subject = ref('');
const text = ref('');
const files = ref<File[]>([]);
const isSending = ref(false);
const problem = ref<string | null>(null);
const ids = { to: useId(), people: useId(), subject: useId(), text: useId(), hint: useId() };
const fileInputRef = useTemplateRef<HTMLInputElement>('fileInput');
const photoInputRef = useTemplateRef<HTMLInputElement>('photoInput');
const isChoosingFromVault = ref(false);
/** As iOS EmailComposeSheet and the reply field: Foto's, Bestand, Uit je kluis. */
const attachItems: PaveMenuItem[] = [
  { id: 'photos', label: EMAIL_ATTACH_PHOTOS, icon: 'IconPhotoSolid' },
  { id: 'file', label: EMAIL_ATTACH_FILE, icon: 'IconPaperclip' },
  { id: 'vault', label: EMAIL_ATTACH_VAULT, icon: 'IconFolder' },
];

function chooseAttach(id: string) {
  if (id === 'photos') photoInputRef.value?.click();
  else if (id === 'file') fileInputRef.value?.click();
  else isChoosingFromVault.value = true;
}
const discardRef = useTemplateRef<{ open: () => void }>('discard');

const people = computed(() => email.state.value.people);
const address = computed(() => email.state.value.account?.address ?? '');
const isForward = computed(() => Boolean(props.forwarding?.length));
const forwardedFiles = computed(() =>
  (props.forwarding ?? []).flatMap((message) =>
    (email.state.value.bodies[message.id]?.attachments ?? []).map((file) => ({ folder: message.ref.folder, uid: message.ref.uid, index: file.index })),
  ),
);
const hasChanges = computed(() => Boolean(to.value.trim() || subject.value.trim() || text.value.trim() || files.value.length));

/** Closing with something written asks first, as on iOS. */
const isShown = computed({
  get: () => isOpen.value,
  set: (open) => {
    if (open || !hasChanges.value || isSending.value) isOpen.value = open;
    else discardRef.value?.open();
  },
});

watch(isOpen, (open) => {
  if (!open) return;
  to.value = props.prefill?.to ?? '';
  subject.value = props.forwarding?.length ? forwardSubject(props.forwarding[0]!.subject) : props.prefill?.subject ?? '';
  text.value = props.prefill?.text ?? '';
  files.value = [];
  problem.value = null;
});

function addFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  files.value = [...files.value, ...Array.from(input.files ?? [])];
  input.value = '';
}

function removeFile(index: number) {
  files.value = files.value.filter((_, position) => position !== index);
}

async function send() {
  const recipients = parseRecipients(to.value, people.value);
  if (!recipients?.length) {
    problem.value = EMAIL_COMPOSE_MISSING_TO;
    return;
  }
  if (!isForward.value && !text.value.trim() && !files.value.length) {
    problem.value = EMAIL_COMPOSE_MISSING_TEXT;
    return;
  }
  if (files.value.reduce((sum, file) => sum + file.size, 0) > 15 * 1024 * 1024) {
    problem.value = EMAIL_TOO_LARGE;
    return;
  }
  isSending.value = true;
  problem.value = null;
  const forwarding = props.forwarding ?? [];
  const result = await email.send({
    to: recipients,
    cc: [],
    subject: subject.value.trim(),
    text: forwarding.length ? forwardBody(text.value, forwarding, email.state.value.bodies) : text.value,
    files: files.value,
    replyTo: null,
    forward: forwardedFiles.value,
  });
  isSending.value = false;
  if (result.error !== null) {
    problem.value = result.error || EMAIL_COMPOSE_FAILED;
    return;
  }
  isOpen.value = false;
  emit('sent', result.threadId);
}

const field = 'w-full rounded-field border border-field-line bg-white px-3 text-sm font-medium text-heading outline-none focus:border-brand';
const label = 'text-sm font-semibold text-heading';
</script>

<template>
  <VaultSheet v-model:open="isShown" :title="isForward ? EMAIL_FORWARD : EMAIL_COMPOSE_TITLE" width="narrow">
    <form id="email-compose" class="flex flex-col gap-4 pb-2" @submit.prevent="send">
      <div class="flex flex-col gap-1.5">
        <label :for="ids.to" :class="label">{{ EMAIL_COMPOSE_TO }}</label>
        <input
          :id="ids.to"
          v-model="to"
          type="text"
          inputmode="email"
          autocomplete="off"
          :list="ids.people"
          :aria-describedby="ids.hint"
          :class="field"
          class="h-11 [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-list-button]:hidden"
        />
        <datalist :id="ids.people">
          <option v-for="person in people" :key="person.address" :value="person.address">{{ person.name ?? person.address }}</option>
        </datalist>
        <p :id="ids.hint" class="text-xs text-subtle">{{ EMAIL_COMPOSE_TO_HINT }}</p>
      </div>

      <div class="flex flex-col gap-1.5">
        <label :for="ids.subject" :class="label">{{ EMAIL_COMPOSE_SUBJECT }}</label>
        <input :id="ids.subject" v-model="subject" type="text" maxlength="300" :class="field" class="h-11" />
      </div>

      <div class="flex flex-col gap-1.5">
        <label :for="ids.text" :class="label">{{ isForward ? EMAIL_NOTE_OPTIONAL : EMAIL_COMPOSE_BODY }}</label>
        <textarea :id="ids.text" v-model="text" :rows="isForward ? 3 : 7" :class="field" class="resize-y py-2.5" />
      </div>

      <!-- What goes along, as iOS shows it under the note. -->
      <div v-if="isForward" class="flex items-center gap-3 rounded-xl border border-card-line bg-surface p-3">
        <PaveAssetIcon name="IconArrowUturnRightSolid" class="size-4 shrink-0 text-brand" />
        <span class="flex min-w-0 flex-col">
          <span class="text-sm font-medium text-heading">
            {{ forwarding!.length === 1 ? EMAIL_FORWARDED_MESSAGE : EMAIL_FORWARDED_THREAD(forwarding!.length) }}
          </span>
          <span v-if="forwardedFiles.length" class="text-xs text-subtle">
            {{ forwardedFiles.length === 1 ? EMAIL_ATTACHMENTS_ONE : EMAIL_ATTACHMENTS_MANY(forwardedFiles.length) }}
          </span>
        </span>
      </div>

      <div class="flex flex-col gap-2">
        <ul v-if="files.length" class="flex flex-wrap gap-1.5">
          <li v-for="(file, index) in files" :key="`${file.name}-${index}`" class="flex max-w-64 items-center gap-1.5 rounded-full bg-surface py-1 pl-2.5 pr-1 text-xs">
            <span translate="no" class="truncate font-medium text-heading">{{ file.name }}</span>
            <span class="shrink-0 text-subtle">{{ fileSize(file.size) }}</span>
            <button
              type="button"
              :aria-label="EMAIL_REMOVE_ATTACHMENT(file.name)"
              class="flex size-5 items-center justify-center rounded-full text-subtle hover:bg-white hover:text-heading"
              @click="removeFile(index)"
            >
              <PaveAssetIcon name="IconXMark" class="size-2.5" />
            </button>
          </li>
        </ul>
        <input ref="fileInput" type="file" multiple class="sr-only" tabindex="-1" @change="addFiles" />
        <input ref="photoInput" type="file" accept="image/*" multiple class="sr-only" tabindex="-1" @change="addFiles" />
        <PaveMenu :items="attachItems" :label="EMAIL_ADD_ATTACHMENT" aligns-left @select="chooseAttach">
          <span class="flex min-h-9 items-center gap-1.5 rounded-field px-2 text-sm font-semibold text-brand hover:bg-tint">
            <PaveAssetIcon name="IconPaperclipSolid" class="size-4" />
            {{ EMAIL_ADD_ATTACHMENT }}
          </span>
        </PaveMenu>
      </div>

      <p v-if="address" class="text-xs text-subtle">{{ EMAIL_COMPOSE_FROM(address) }}</p>
      <p v-if="problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">{{ problem }}</p>
    </form>

    <template #footer>
      <button
        type="submit"
        form="email-compose"
        :disabled="isSending"
        class="min-h-11 w-full rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {{ isSending ? EMAIL_COMPOSE_SENDING : EMAIL_COMPOSE_SEND }}
      </button>
    </template>
  </VaultSheet>

  <EmailVaultPickerDialog v-model:open="isChoosingFromVault" @add="files = [...files, ...$event]" />

  <LayoutConfirmSheet
    ref="discard"
    :title="EMAIL_DISCARD_TITLE"
    :confirm-label="EMAIL_DISCARD"
    :cancel-label="EMAIL_DISCARD_KEEP"
    @confirm="isOpen = false"
  />
</template>
