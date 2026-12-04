<script setup lang="ts">
import type { ShareSelection, ShareStart, ShareTemplate } from '~/types/share';

// Profiel en delen (iOS ProfileScreen): who you are as others see you, what you share now and with whom, your
// selections, who looked, and what sharing means. In the web's shape: the list on the left and what you opened on the
// right (on a small screen one at a time). What is open is in the address (?deel= for a share, ?toon= for a page), so
// the back button and a link from elsewhere work.
useHead({ title: `${SHARE_PAGE_TITLE} - PAVE` });
definePageMeta({ showsChats: true });
useScreenChat();

type Pane = 'wie-keek' | 'beursdag' | 'uitleg';

const PANES: Pane[] = ['wie-keek', 'beursdag', 'uitleg'];

const route = useRoute();
const router = useRouter();
const sharing = useSharing();
const vault = useVault();
const account = useAccount();

const isShareOpen = ref(false);
const shareStart = ref<ShareStart>({ kind: 'profile' });
const isSelectionOpen = ref(false);
const editedSelection = ref<ShareSelection | null>(null);
const showsEarlier = ref(false);
const earlierId = useId();

const state = computed(() => sharing.state.value);
const canShare = computed(() => state.value.status === 'ready' && vault.state.value.status === 'ready');
const selections = computed(() => state.value.selections ?? []);
/** The kinds of recipient you have no selection for yet. */
const openTemplates = computed(() => SHARE_TEMPLATES.filter((template) => !selections.value.some((selection) => selection.template === template)));
const endingSoon = computed(() => sharesEndingSoon(state.value.shares));

const shareId = computed(() => (typeof route.query.deel === 'string' ? route.query.deel : null));
const pane = computed<Pane | null>(() => PANES.find((name) => name === route.query.toon) ?? null);
const opened = computed(() => sharing.find(shareId.value));
/** Something is open beside the list; on a small screen it takes the place of the list. */
const hasDetail = computed(() => Boolean(shareId.value || pane.value));

function show(query: { deel?: string; toon?: Pane }) {
  router.push({ query });
}

function openShare(start: ShareStart) {
  shareStart.value = start;
  isShareOpen.value = true;
}

function editSelection(selection: ShareSelection) {
  editedSelection.value = selection;
  isSelectionOpen.value = true;
}

function makeSelection(template: ShareTemplate) {
  editSelection(starterSelection(template, vault.state.value.items, SHARE_SELECTION_NAMES[template]));
}

// What Ayla set up here (iOS shareFromAyla): sharing with someone, taking a share back, or a new selection. She never
// shares, stops or keeps anything herself; the screen opens and you confirm.
const aylaActions = useAylaActions();
const stopShareId = ref<string | null>(null);
watch(
  aylaActions.profileRequest,
  async (request) => {
    if (!request) return;
    aylaActions.profileRequest.value = null;
    // After the dialogs are on the page: opening one that mounts already open would skip its start.
    await nextTick();
    if (request.kind === 'share') openShare({ kind: 'template', template: 'employer', recipient: request.who, ...(request.days ? { days: request.days } : {}) });
    else if (request.kind === 'stop') stopShareId.value = request.shareId;
    else editSelection(request.selection);
  },
  { immediate: true },
);
watch(shareId, (id) => {
  if (id !== stopShareId.value) stopShareId.value = null;
});

onMounted(() => {
  // Sharing chooses from the vault, which may not have been opened yet.
  vault.load();
  account.load();
  sharing.load();
});

const moreRows = computed(() => [
  { pane: 'beursdag' as const, icon: 'IconQrcode' as const, title: SHARE_FAIR_DAY, detail: SHARE_FAIR_DAY_HINT },
  { pane: 'wie-keek' as const, icon: 'IconClockSolid' as const, title: SHARE_REPORT, detail: SHARE_REPORT_HINT },
  { pane: 'uitleg' as const, icon: 'IconShieldCheckSolid' as const, title: SHARE_PRIVACY, detail: null },
]);

const listRow =
  'flex w-full items-center gap-3 px-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand';
</script>

<template>
  <div data-page-tour="profile" :data-page-tour-ready="canShare" class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView screen="profile">
      <template #empty>
  <main class="quiet-scroll flex min-h-0 flex-1 flex-col bg-surface pb-[var(--ayla-float-height,10rem)]">
    <header class="flex shrink-0 items-center gap-2 px-4 pt-7.5 sm:px-13.25">
      <LayoutMenuLogo />
      <AylaSlashIcon class="h-7.5 w-4.5" />
      <h1 class="text-3xl font-semibold text-brand">{{ SHARE_PAGE_TITLE }}</h1>
    </header>

    <div class="mx-auto flex min-h-0 w-full max-w-300 flex-1 flex-col px-4 pb-6 pt-6 sm:px-13.25">
      <div class="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-card-line bg-white">
        <div
          :class="hasDetail ? 'max-lg:hidden' : ''"
          class="flex w-full min-w-0 flex-col gap-5 overflow-y-auto border-card-line bg-surface p-4 lg:w-104 lg:shrink-0 lg:border-r"
        >
          <ShareProfileCard data-page-onboarding="profile-card" :can-share="canShare" @quick-share="openShare({ kind: 'profile' })" />
          <p class="px-1 text-xs text-subtle">{{ SHARE_INTRO }}</p>

          <p v-if="state.status === 'loading'" role="status" class="px-1 text-sm text-subtle">{{ SHARE_LOADING }}</p>
          <p v-else-if="state.status === 'notSetUp'" class="rounded-xl bg-white p-3 text-sm text-subtle">{{ SHARE_NOT_SET_UP }}</p>
          <div v-else-if="state.status === 'failed'" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
            {{ SHARE_LOAD_FAILED }}
            <button type="button" class="ml-1 font-semibold underline" @click="sharing.load()">{{ SHARE_TRY_AGAIN }}</button>
          </div>
          <template v-else>
            <button
              v-for="share in endingSoon"
              :key="share.id"
              type="button"
              class="flex items-start gap-3 rounded-2xl bg-tint p-3.5 text-left hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              @click="show({ deel: share.id })"
            >
              <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[share.template]" />
              <span class="flex min-w-0 flex-col gap-0.5">
                <span class="text-sm font-semibold text-heading">{{ shareRecipient(share) }}</span>
                <span class="text-xs text-heading">{{ SHARE_ENDS_SOON }}</span>
              </span>
            </button>

            <SharePanel v-if="sharing.live.value.length" data-page-onboarding="profile-sharing" :title="SHARE_LIVE">
              <ShareRow
                v-for="share in sharing.live.value"
                :key="share.id"
                :share="share"
                :is-selected="share.id === shareId"
                @open="show({ deel: share.id })"
              />
            </SharePanel>
            <div v-else data-page-onboarding="profile-sharing" class="flex flex-col gap-1 px-1">
              <h2 class="text-sm font-semibold text-heading">{{ SHARE_NOTHING_SHARED }}</h2>
              <p class="text-xs text-subtle">{{ SHARE_NOTHING_SHARED_HINT }}</p>
            </div>

            <div class="flex flex-col gap-1.5">
              <SharePanel data-page-onboarding="profile-selections" :title="SHARE_SELECTIONS">
                <div v-for="selection in selections" :key="selection.id" class="flex items-center gap-2 pr-3">
                  <button type="button" :class="listRow" class="min-w-0 flex-1 hover:bg-surface" :title="SHARE_SELECTION_EDIT" @click="editSelection(selection)">
                    <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[selection.template]" />
                    <span class="flex min-w-0 flex-col gap-0.5">
                      <span class="line-clamp-2 text-sm font-semibold text-heading">{{ selection.name }}</span>
                      <span class="text-xs text-subtle">{{ shareSelectionSummary(selection) }}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    :disabled="!canShare"
                    :aria-label="SHARE_SELECTION_SHARE_LABEL(selection.name)"
                    class="min-h-9 shrink-0 rounded-full bg-brand px-3.5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
                    @click="openShare({ kind: 'selection', id: selection.id })"
                  >
                    {{ SHARE_SELECTION_SHARE }}
                  </button>
                </div>
                <div v-for="template in openTemplates" :key="template" class="flex items-center gap-2 pr-3">
                  <button
                    type="button"
                    :disabled="!canShare"
                    :class="listRow"
                    class="min-w-0 flex-1 hover:bg-surface"
                    :title="SHARE_SELECTION_NEW"
                    @click="makeSelection(template)"
                  >
                    <ShareTileIcon :name="SHARE_TEMPLATE_ICONS[template]" />
                    <span class="flex min-w-0 flex-col gap-0.5">
                      <span class="text-sm font-semibold text-heading">{{ SHARE_TEMPLATE_TITLES[template] }}</span>
                      <span class="text-xs text-subtle">{{ SHARE_TEMPLATE_HINTS[template] }}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    :disabled="!canShare"
                    :aria-label="SHARE_SELECTION_SHARE_LABEL(SHARE_TEMPLATE_TITLES[template])"
                    class="min-h-9 shrink-0 rounded-full bg-brand px-3.5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
                    @click="openShare({ kind: 'template', template })"
                  >
                    {{ SHARE_SELECTION_SHARE }}
                  </button>
                </div>
              </SharePanel>
              <p class="px-1 text-xs text-subtle">{{ SHARE_SELECTIONS_HINT }}</p>
            </div>
          </template>

          <SharePanel :title="SHARE_MORE">
            <button
              v-for="row in moreRows"
              :key="row.pane"
              type="button"
              :aria-current="pane === row.pane ? 'true' : undefined"
              :class="[listRow, pane === row.pane ? 'bg-surface shadow-[inset_3px_0_0_var(--color-brand)]' : 'hover:bg-surface']"
              @click="show({ toon: row.pane })"
            >
              <ShareTileIcon :name="row.icon" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="text-sm font-semibold text-heading">{{ row.title }}</span>
                <span v-if="row.detail" class="text-xs text-subtle">{{ row.detail }}</span>
              </span>
              <PaveAssetIcon name="IconChevronRightSolid" class="size-4.5 shrink-0 text-subtle" />
            </button>
          </SharePanel>

          <section v-if="sharing.ended.value.length" class="flex flex-col gap-2">
            <button
              type="button"
              :aria-expanded="showsEarlier"
              :aria-controls="earlierId"
              class="flex min-h-10 items-center justify-between rounded-md px-1 text-sm font-semibold text-subtle focus-visible:outline-2 focus-visible:outline-brand"
              @click="showsEarlier = !showsEarlier"
            >
              {{ SHARE_EARLIER }} · {{ sharing.ended.value.length }}
              <PaveAssetIcon name="IconChevronDown" :class="showsEarlier ? 'rotate-180' : ''" class="size-3" />
            </button>
            <SharePanel v-if="showsEarlier" :id="earlierId">
              <ShareRow
                v-for="share in sharing.ended.value"
                :key="share.id"
                :share="share"
                :is-selected="share.id === shareId"
                @open="show({ deel: share.id })"
              />
            </SharePanel>
          </section>
        </div>

        <div :class="hasDetail ? '' : 'max-lg:hidden'" class="min-w-0 flex-1 overflow-y-auto">
          <ShareDetail v-if="opened" :key="opened.id" :share="opened" :asks-to-stop="stopShareId === opened.id" @back="show({})" />
          <div v-else-if="shareId" class="flex h-full flex-col">
            <SharePaneHeader :title="state.status === 'loading' ? SHARE_LOADING : SHARE_GONE_TITLE" :subtitle="state.status === 'loading' ? undefined : SHARE_GONE" @back="show({})" />
          </div>
          <ShareFairDay v-else-if="pane === 'beursdag'" @back="show({})" />
          <SharePrivacy v-else-if="pane === 'uitleg'" @back="show({})" />
          <ShareReport v-else @back="show({})" @open="show({ deel: $event })" />
        </div>
      </div>
    </div>

    <ShareDialog v-model:open="isShareOpen" :start="shareStart" @shared="show({ deel: $event })" />
    <ShareSelectionDialog v-model:open="isSelectionOpen" :selection="editedSelection" />
  </main>
      </template>
    </AylaChatView>
  </div>
</template>
