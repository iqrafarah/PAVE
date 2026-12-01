<script setup lang="ts">
import type { ShareTemplate } from '~/types/share';
import type { VaultFile, VaultItem } from '~/types/vault';

// iOS ShareComposerItems: the evidence to choose from, per kind, with its status and whether this recipient needs it.
// Under a chosen piece with a document: whether its files go along, and which of them when there are several.
const props = defineProps<{
  items: VaultItem[];
  template: ShareTemplate;
  // A selection can show chosen evidence briefly; the share screen cannot.
  offersBrief?: boolean;
}>();

const chosen = defineModel<string[]>('chosen', { required: true });
const files = defineModel<string[]>('files', { required: true });
const hidden = defineModel<string[]>('hidden', { required: true });
const brief = defineModel<string[]>('brief', { default: () => [] });

const groups = computed(() =>
  VAULT_CATEGORIES.map((category) => ({
    category,
    items: shareableItems(props.items).filter((item) => item.category === category),
  })).filter((group) => group.items.length),
);

function toggled(list: string[], id: string) {
  return list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];
}

function detail(item: VaultItem) {
  return [item.organisationName, shownItemPeriod(item)].filter(Boolean).join(' · ');
}

function fileCount(item: VaultItem) {
  return files.value.includes(item.id) ? shareDocuments(item, hidden.value).length : shareDocuments(item).length;
}

/** One file of evidence with several. Turning the last one off turns the files of this evidence off altogether. */
function toggleFile(item: VaultItem, file: VaultFile) {
  if (hidden.value.includes(file.id)) {
    hidden.value = hidden.value.filter((id) => id !== file.id);
    return;
  }
  const next = [...hidden.value, file.id];
  if (shareDocuments(item, next).length) {
    hidden.value = next;
    return;
  }
  const own = shareDocuments(item).map((document) => document.id);
  files.value = files.value.filter((id) => id !== item.id);
  hidden.value = hidden.value.filter((id) => !own.includes(id));
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <div v-if="!groups.length" class="flex flex-col items-center gap-4 py-6">
      <LayoutEmptyState icon="IconFolder" :title="SHARE_VAULT_EMPTY_TITLE" :message="SHARE_VAULT_EMPTY" />
      <NuxtLink
        to="/kluis"
        class="flex min-h-10 items-center rounded-field bg-field-line px-4 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {{ SHARE_TO_VAULT }}
      </NuxtLink>
    </div>
    <SharePanel v-for="group in groups" :key="group.category" :title="VAULT_CATEGORY_PLURALS[group.category]">
      <div v-for="item in group.items" :key="item.id" class="flex flex-col">
        <label
          class="flex cursor-pointer items-start gap-3 px-3 py-3 hover:bg-surface has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand"
        >
          <input type="checkbox" class="sr-only" :checked="chosen.includes(item.id)" @change="chosen = toggled(chosen, item.id)" />
          <ShareCheckMark :is-on="chosen.includes(item.id)" class="mt-0.5" />
          <span class="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span class="text-sm font-semibold text-heading">{{ item.title }}</span>
            <span v-if="detail(item)" class="text-xs text-subtle">{{ detail(item) }}</span>
            <span v-if="chosen.includes(item.id) && !shareTemplateNeeds(template, item.category)" class="text-xs text-warning">
              {{ SHARE_NOT_NEEDED }}
            </span>
            <VaultStatusBadge :status="item.status" :is-awaiting="isAwaitingReview(item)" />
          </span>
        </label>
        <div v-if="chosen.includes(item.id) && (offersBrief || hasShareDocument(item))" class="flex flex-col gap-1 pb-3 pl-11 pr-3">
          <fieldset v-if="offersBrief" class="flex gap-1.5">
            <legend class="sr-only">{{ SHARE_DETAIL_LABEL }}: {{ item.title }}</legend>
            <label
              v-for="option in [false, true]"
              :key="String(option)"
              :class="brief.includes(item.id) === option ? 'border-brand bg-tint text-brand' : 'border-card-line bg-white text-subtle hover:bg-surface'"
              class="flex min-h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input
                type="radio"
                class="sr-only"
                :name="`brief-${item.id}`"
                :checked="brief.includes(item.id) === option"
                @change="brief = option ? [...brief, item.id] : brief.filter((id) => id !== item.id)"
              />
              {{ option ? SHARE_DETAIL_BRIEF : SHARE_DETAIL_FULL }}
            </label>
          </fieldset>
          <template v-if="hasShareDocument(item)">
            <label
              class="flex min-h-8 cursor-pointer items-center gap-2 self-start rounded-md pr-2 text-xs font-medium text-heading has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input type="checkbox" class="sr-only" :checked="files.includes(item.id)" @change="files = toggled(files, item.id)" />
              <ShareCheckMark :is-on="files.includes(item.id)" small />
              {{ SHARE_WITH_FILE(fileCount(item)) }}
            </label>
            <template v-if="files.includes(item.id) && shareDocuments(item).length > 1">
              <label
                v-for="file in shareDocuments(item)"
                :key="file.id"
                class="ml-6 flex min-h-8 cursor-pointer items-center gap-2 self-start rounded-md pr-2 text-xs text-subtle has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
              >
                <input
                  type="checkbox"
                  class="sr-only"
                  :checked="!hidden.includes(file.id)"
                  :aria-label="SHARE_FILE_GOES(file.name)"
                  @change="toggleFile(item, file)"
                />
                <ShareCheckMark :is-on="!hidden.includes(file.id)" small />
                <span class="break-all">{{ file.name }}</span>
              </label>
            </template>
          </template>
        </div>
      </div>
    </SharePanel>
  </div>
</template>
