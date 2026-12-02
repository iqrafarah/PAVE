<script setup lang="ts">
import type { ShareContent } from '~/types/share';
import type { VaultItem } from '~/types/vault';

// iOS ShareRecipientPreview: what the recipient will see on the web page, drawn from your own vault, so looking at it
// is not written down as a look.
const props = defineProps<{
  content: ShareContent;
  itemIds: string[];
  // "Gedeeld met … · nog 3 dagen · alleen bekijken".
  note: string;
}>();

const vault = useVault();
const account = useAccount();

const profile = computed(() => props.content.profile ?? { name: '' });
// The recipient never sees evidence that was turned down (share-view leaves it out).
const items = computed(() => vault.state.value.items.filter((item) => props.itemIds.includes(item.id) && item.status !== 'rejected'));
const documents = computed(() => [props.content.cv ? APPLY_CV : null, props.content.letter ? APPLY_LETTER : null].filter((title) => title !== null));
const groups = computed(() =>
  VAULT_CATEGORIES.map((category) => ({ category, items: items.value.filter((item) => item.category === category) })).filter(
    (group) => group.items.length,
  ),
);
const verified = computed(() => items.value.filter((item) => item.status === 'verified').length);

function isBrief(item: VaultItem) {
  return props.content.brief?.includes(item.id) ?? false;
}

function filesOf(item: VaultItem) {
  return props.content.files?.includes(item.id) ? shareDocuments(item, props.content.hiddenFiles ?? []) : [];
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <p class="rounded-xl bg-tint p-3 text-xs font-medium text-brand">{{ SHARE_PREVIEW_LABEL }}</p>
    <div class="flex items-center gap-3.5">
      <SettingsAccountBadge :name="profile.name" :avatar-url="profile.showsPhoto ? account.state.value.avatarUrl : null" size="large" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <p class="font-heading text-xl font-semibold text-heading">{{ profile.name || SHARE_NAME_MISSING }}</p>
        <p v-if="profile.headline" class="text-sm font-medium text-subtle">{{ profile.headline }}</p>
        <p v-if="profile.email" class="break-all text-sm text-subtle">{{ profile.email }}</p>
      </div>
    </div>
    <p v-if="profile.summary" class="text-sm text-heading">{{ profile.summary }}</p>
    <p class="text-xs text-subtle">{{ note }}</p>
    <p class="text-xs font-medium text-brand">{{ SHARE_EVIDENCE_COUNT(items.length, verified) }}</p>
    <p v-if="itemIds.length > items.length" class="text-xs text-subtle">{{ SHARE_RECIPIENT_NO_ITEMS }}</p>

    <SharePanel v-if="documents.length" :title="SHARE_APPLICATION">
      <div v-for="title in documents" :key="title" class="flex items-center gap-3 px-3 py-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-brand" aria-hidden="true">
          <PaveAssetIcon name="IconDocumentTextSolid" class="size-4.5" />
        </span>
        <span class="min-w-0 flex-1 text-sm font-semibold text-heading">{{ title }}</span>
        <span class="text-xs text-subtle">{{ SHARE_RECIPIENT_PDF }}</span>
      </div>
    </SharePanel>

    <SharePanel v-for="group in groups" :key="group.category" :title="VAULT_CATEGORY_PLURALS[group.category]">
      <article v-for="item in group.items" :key="item.id" class="flex flex-col gap-1.5 px-3 py-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h4 class="min-w-0 text-sm font-semibold text-heading">{{ item.title }}</h4>
          <span
            :class="item.status === 'verified' ? 'bg-status-verified-surface text-brand' : 'bg-surface text-subtle'"
            class="rounded-md px-1.5 py-0.5 text-xs font-medium"
          >
            {{ item.status === 'verified' ? SHARE_RECIPIENT_VERIFIED : SHARE_RECIPIENT_NOT_VERIFIED }}
          </span>
        </div>
        <p v-if="itemPlace(item) || shownItemPeriod(item)" class="text-xs text-subtle">
          {{ [itemPlace(item), shownItemPeriod(item)].filter(Boolean).join(' · ') }}
        </p>
        <template v-if="!isBrief(item)">
          <p v-if="item.description" class="whitespace-pre-line text-sm text-heading">{{ item.description }}</p>
          <ul v-if="item.skills.length" class="flex flex-wrap gap-1.5">
            <li v-for="skill in item.skills" :key="skill" class="rounded-full bg-chip px-2 py-0.5 text-xs text-heading">{{ skill }}</li>
          </ul>
        </template>
        <div v-if="filesOf(item).length" class="flex flex-col gap-1">
          <p class="text-xs font-semibold text-subtle">{{ SHARE_RECIPIENT_FILES }}</p>
          <p v-for="file in filesOf(item)" :key="file.id" class="flex items-center gap-1.5 text-xs text-heading">
            <PaveAssetIcon :name="file.mimeType.startsWith('image/') ? 'IconPhotoSolid' : 'IconDocumentSolid'" class="size-3.5 text-brand" />
            <span class="break-all">{{ file.name }}</span>
          </p>
        </div>
      </article>
    </SharePanel>
    <p class="text-xs text-subtle">{{ SHARE_RECIPIENT_FOOTER }}</p>
  </div>
</template>
