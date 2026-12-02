<script setup lang="ts">
import type { ProfileShare } from '~/types/share';

// iOS ShareDetailView: one share with its code and link, how long still, who looked, and pausing, extending or
// taking it back. A share that ended only shows what it was and who looked.
const props = defineProps<{
  share: ProfileShare;
  // Ayla opened it to stop sharing: the question whether to take it back comes up at once; you answer it yourself.
  asksToStop?: boolean;
}>();

defineEmits<{ back: [] }>();

const sharing = useSharing();
const isExtending = ref(false);
const isPreviewOpen = ref(false);
const confirmSheet = useTemplateRef('confirm');
const extendId = useId();

const state = computed(() => shareState(props.share));
const isLive = computed(() => state.value === 'active' || state.value === 'paused');
const isBusy = computed(() => sharing.state.value.busyShareId === props.share.id);
const hasNamedLook = computed(() => props.share.looks.some((look) => look.viewerName || look.viewerOrganisation));
const endsSoon = computed(() => sharesEndingSoon([props.share]).length > 0);

onMounted(() => {
  if (props.asksToStop && isLive.value) confirmSheet.value?.open();
});

async function extend(days: (typeof SHARE_EXTEND_DAYS)[number]) {
  isExtending.value = false;
  await sharing.extend(props.share, days);
}

const row =
  'flex min-h-12 w-full items-center gap-3 px-3 text-left text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-50';
</script>

<template>
  <article class="flex min-h-full flex-col">
    <SharePaneHeader :title="share.title" @back="$emit('back')">
      <template #icon><ShareTileIcon :name="SHARE_TEMPLATE_ICONS[share.template]" :is-muted="!isLive" /></template>
      <p class="mt-1 text-sm text-subtle">{{ shareRecipient(share) }}</p>
      <p :class="state === 'paused' ? 'text-warning' : isLive ? 'text-brand' : 'text-subtle'" class="mt-1 text-xs font-semibold">
        {{ shareRemaining(share) }}
      </p>
      <p v-if="share.purpose && share.purpose !== share.title" class="mt-1 text-xs text-subtle">{{ share.purpose }}</p>
    </SharePaneHeader>

    <div class="mx-auto flex w-full max-w-160 flex-col gap-5 p-6 max-sm:p-4">
      <p v-if="sharing.state.value.problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
        {{ sharing.state.value.problem }}
      </p>
      <p v-if="!isLive" class="rounded-xl bg-surface p-3 text-sm text-subtle">{{ SHARE_ENDED_NOTE[state === 'revoked' ? 'revoked' : 'expired'] }}</p>

      <template v-if="isLive">
        <p v-if="endsSoon" class="rounded-xl bg-tint p-3 text-sm font-medium text-heading">{{ SHARE_ENDS_SOON }}</p>
        <ShareCodeCard :share="share" :is-dimmed="state === 'paused'" />

        <SharePanel :title="SHARE_MANAGE">
          <button type="button" :class="row" class="text-heading" :disabled="isBusy" @click="sharing.setPaused(share, state !== 'paused')">
            <ShareTileIcon :name="state === 'paused' ? 'IconPlaySolid' : 'IconPauseSolid'" />
            {{ state === 'paused' ? SHARE_RESUME : SHARE_PAUSE }}
          </button>
          <div class="flex flex-col">
            <button
              type="button"
              :class="row"
              class="text-heading"
              :disabled="isBusy"
              :aria-expanded="isExtending"
              :aria-controls="extendId"
              @click="isExtending = !isExtending"
            >
              <ShareTileIcon name="IconClockSolid" />
              <span class="flex-1">{{ SHARE_EXTEND }}</span>
              <PaveAssetIcon name="IconChevronDown" :class="isExtending ? 'rotate-180' : ''" class="size-3 text-subtle" />
            </button>
            <div v-if="isExtending" :id="extendId" class="flex flex-wrap gap-2 px-3 pb-3 pl-15">
              <button
                v-for="days in SHARE_EXTEND_DAYS"
                :key="days"
                type="button"
                :disabled="isBusy"
                class="min-h-9 rounded-full border border-card-line bg-white px-3 text-sm font-medium text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                @click="extend(days)"
              >
                {{ SHARE_EXTEND_BY(days) }}
              </button>
            </div>
          </div>
          <button type="button" :class="row" class="text-heading" @click="isPreviewOpen = true">
            <ShareTileIcon name="IconUserSolid" />
            {{ SHARE_PREVIEW }}
          </button>
          <button type="button" :class="row" class="text-danger" :disabled="isBusy" @click="confirmSheet?.open()">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-status-rejected-surface" aria-hidden="true">
              <PaveAssetIcon name="IconTrashSolid" class="size-4.5" />
            </span>
            {{ SHARE_REVOKE }}
          </button>
        </SharePanel>
      </template>

      <SharePanel :title="SHARE_LOOKS_TITLE">
        <p v-if="!share.looks.length" class="px-3 py-3 text-sm text-subtle">{{ SHARE_NO_LOOKS }}</p>
        <div v-for="look in share.looks.slice(0, 50)" :key="look.id" class="flex items-center gap-3 px-3 py-2.5">
          <ShareTileIcon :name="look.action === 'download' ? 'IconFolderArrowDownSolid' : 'IconEyeSolid'" />
          <span class="min-w-0 flex-1 text-sm font-medium text-heading">{{ shareLookText(look) }}</span>
          <time :datetime="look.date" class="shrink-0 text-xs tabular-nums text-subtle">{{ notificationTime(look.date) }}</time>
        </div>
      </SharePanel>
      <p v-if="hasNamedLook" class="-mt-3 px-1 text-xs text-subtle">{{ SHARE_LOOK_UNCHECKED }}</p>
    </div>

    <LayoutConfirmSheet
      ref="confirm"
      :title="SHARE_REVOKE_QUESTION(share.recipientName)"
      :message="SHARE_REVOKE_HINT"
      :confirm-label="SHARE_REVOKE"
      @confirm="sharing.revoke(share)"
    />
    <VaultSheet v-model:open="isPreviewOpen" :title="SHARE_PREVIEW">
      <ShareRecipientPreview :content="share.content" :item-ids="share.itemIds" :note="SHARE_RECIPIENT_FOR(share, shareRemaining(share))" class="pb-8" />
    </VaultSheet>
  </article>
</template>
