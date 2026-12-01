<script setup lang="ts">
import type { ProfileShare } from '~/types/share';

// iOS ShareCodeCard: the QR code of a share and its link, to let someone scan or to send.
const props = defineProps<{ share: ProfileShare; isDimmed?: boolean }>();

const path = computed(() => `/gedeeld/${props.share.code}`);
const link = ref('');
const qr = ref('');
const isLocal = ref(false);
const isCopied = ref(false);
const canSend = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;

function prepare() {
  link.value = `${window.location.origin}${path.value}`;
  qr.value = qrImage(path.value);
  isLocal.value = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  canSend.value = typeof navigator.share === 'function';
}

onMounted(prepare);
watch(path, prepare);
onBeforeUnmount(() => clearTimeout(copiedTimer));

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value);
  } catch {
    return;
  }
  isCopied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (isCopied.value = false), 2500);
}

function send() {
  navigator.share({ title: props.share.title, url: link.value }).catch(() => {});
}

const button =
  'flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-field bg-field-line px-3 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <div class="flex flex-col items-center gap-3 rounded-xl border border-card-line bg-white p-4">
    <img
      v-if="qr"
      :src="qr"
      :alt="SHARE_QR_ALT(share.recipientName)"
      width="208"
      height="208"
      :class="isDimmed ? 'opacity-30' : ''"
      class="size-52 rounded-xl bg-white"
    />
    <span v-else class="size-52 rounded-xl bg-surface" aria-hidden="true" />
    <p class="max-w-full break-all text-center text-xs text-subtle">
      <span class="sr-only">{{ SHARE_LINK }}: </span>{{ link }}
    </p>
    <div class="flex w-full flex-wrap gap-2">
      <button type="button" :class="button" @click="copy">
        <PaveAssetIcon :name="isCopied ? 'IconCheckBadgeSolid' : 'IconDocumentDuplicate'" class="size-4" />
        <span aria-live="polite">{{ isCopied ? SHARE_COPIED : SHARE_COPY }}</span>
      </button>
      <button v-if="canSend" type="button" :class="button" @click="send">{{ SHARE_SEND_LINK }}</button>
    </div>
    <p v-if="isLocal" class="w-full rounded-xl bg-surface p-3 text-xs text-subtle">{{ SHARE_LOCAL_ONLY }}</p>
  </div>
</template>
