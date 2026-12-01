<script setup lang="ts">
import type { ShareDays, ShareSelection, ShareTemplate } from '~/types/share';

// "Nieuwe selectie" and "Selectie aanpassen" (iOS SavedProfileEditor): its name, for whom, the line under your name,
// a few sentences about you, your e-mail, how long a share of it lasts, and which evidence goes in, each briefly or in
// full and with or without its files. Keeping a selection shares nothing.
const props = defineProps<{
  // The selection to change, or a first one for a kind of recipient (without an id).
  selection: ShareSelection | null;
}>();

const isOpen = defineModel<boolean>('open', { required: true });

const sharing = useSharing();
const vault = useVault();

const name = ref('');
const template = ref<ShareTemplate>('employer');
const headline = ref('');
const summary = ref('');
const includesEmail = ref(true);
const days = ref<ShareDays>(14);
const chosen = ref<string[]>([]);
const brief = ref<string[]>([]);
const files = ref<string[]>([]);
const hidden = ref<string[]>([]);
const isSaving = ref(false);
const confirmSheet = useTemplateRef('confirm');
const ids = { name: useId(), headline: useId(), summary: useId() };

const isNew = computed(() => !props.selection?.id);
const items = computed(() => vault.state.value.items);

/** In the order of the vault, so the recipient sees it as you keep it. */
const kept = computed<ShareSelection>(() => {
  const itemIds = items.value.map((item) => item.id).filter((id) => chosen.value.includes(id));
  const fileIds = files.value.filter((id) => itemIds.includes(id));
  return {
    id: props.selection?.id ?? '',
    name: name.value,
    template: template.value,
    itemIds,
    briefIds: brief.value.filter((id) => itemIds.includes(id)),
    headline: headline.value,
    includesEmail: includesEmail.value,
    fileIds,
    hiddenFileIds: meaningfulHiddenFiles(hidden.value, items.value, fileIds),
    summary: summary.value,
    // What fits the recipient is not kept, so it follows when that changes.
    days: days.value === shareTemplateDays(template.value) ? null : days.value,
  };
});
const problem = computed(() => shareSelectionProblem(kept.value));

watch(isOpen, (open) => {
  if (!open || !props.selection) return;
  const { selection } = props;
  sharing.state.value.problem = null;
  name.value = selection.name;
  template.value = selection.template;
  headline.value = selection.headline;
  summary.value = selection.summary;
  includesEmail.value = selection.includesEmail;
  days.value = selection.days ?? shareTemplateDays(selection.template);
  chosen.value = [...selection.itemIds];
  brief.value = [...selection.briefIds];
  files.value = [...selection.fileIds];
  hidden.value = [...selection.hiddenFileIds];
});

/** Another recipient brings its own usual duration, unless you picked one yourself. */
function chooseTemplate(next: ShareTemplate) {
  if (days.value === shareTemplateDays(template.value)) days.value = shareTemplateDays(next);
  template.value = next;
}

async function save() {
  if (problem.value || isSaving.value) return;
  isSaving.value = true;
  const isSaved = await sharing.saveSelection(kept.value);
  isSaving.value = false;
  if (isSaved) isOpen.value = false;
}

async function remove() {
  if (!props.selection?.id) return;
  if (await sharing.deleteSelection(props.selection.id)) isOpen.value = false;
}

const field =
  'w-full rounded-field border border-field-line bg-white px-3 text-sm font-medium text-heading outline-none placeholder:font-normal placeholder:text-subtle focus:border-brand';
const label = 'text-sm font-semibold text-heading';
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="isNew ? SHARE_SELECTION_NEW : SHARE_SELECTION_EDIT">
    <form id="share-selection" class="flex flex-col gap-5 pb-2" novalidate @submit.prevent="save">
      <div class="flex flex-col gap-1.5">
        <label :for="ids.name" :class="label">{{ SHARE_SELECTION_NAME }}</label>
        <input :id="ids.name" v-model="name" type="text" maxlength="80" :class="field" class="h-11" />
      </div>

      <fieldset class="flex flex-col gap-2">
        <legend class="mb-2 px-1 text-sm font-semibold text-subtle">{{ SHARE_SELECTION_FOR }}</legend>
        <div class="flex flex-wrap gap-2">
          <label
            v-for="option in SHARE_TEMPLATES"
            :key="option"
            :class="template === option ? 'border-brand bg-brand text-white' : 'border-card-line bg-white text-heading hover:bg-surface'"
            class="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
          >
            <input type="radio" name="share-template" class="sr-only" :checked="template === option" @change="chooseTemplate(option)" />
            <PaveAssetIcon :name="SHARE_TEMPLATE_ICONS[option]" class="size-3.5" />
            {{ SHARE_TEMPLATE_TITLES[option] }}
          </label>
        </div>
      </fieldset>

      <section class="flex flex-col gap-4">
        <div class="flex flex-col gap-1.5">
          <label :for="ids.headline" :class="label">{{ SHARE_HEADLINE }}</label>
          <input :id="ids.headline" v-model="headline" type="text" maxlength="120" :placeholder="SHARE_HEADLINE_PROMPT" :class="field" class="h-11" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label :for="ids.summary" :class="label">{{ SHARE_SELECTION_SUMMARY }}</label>
          <textarea
            :id="ids.summary"
            v-model="summary"
            rows="3"
            :maxlength="SHARE_SUMMARY_LIMIT"
            :placeholder="SHARE_SELECTION_SUMMARY_PROMPT"
            :class="field"
            class="resize-y py-2.5"
          />
        </div>
        <div class="rounded-xl border border-card-line bg-white px-3 py-1">
          <SettingsSwitch v-model="includesEmail" :title="SHARE_EMAIL" />
        </div>
      </section>

      <ShareDaysChips v-model="days" :label="SHARE_HOW_LONG" />

      <section class="flex flex-col gap-3">
        <div class="flex flex-col gap-1 px-1">
          <h3 class="text-sm font-semibold text-heading">{{ SHARE_SELECTION_ITEMS }}</h3>
          <p class="text-xs text-subtle">{{ SHARE_DETAIL_EXPLAINED }}</p>
        </div>
        <ShareItemsPicker
          v-model:chosen="chosen"
          v-model:files="files"
          v-model:hidden="hidden"
          v-model:brief="brief"
          :items="items"
          :template="template"
          offers-brief
        />
      </section>

      <button
        v-if="!isNew"
        type="button"
        class="flex min-h-10 items-center gap-2 self-start rounded-field px-2 text-sm font-medium text-danger hover:bg-status-rejected-surface focus-visible:outline-2 focus-visible:outline-brand"
        @click="confirmSheet?.open()"
      >
        <PaveAssetIcon name="IconTrashSolid" class="size-4" />
        {{ SHARE_SELECTION_DELETE }}
      </button>
    </form>

    <template #footer>
      <p
        v-if="sharing.state.value.problem || problem"
        :role="sharing.state.value.problem ? 'alert' : undefined"
        :class="sharing.state.value.problem ? 'text-danger' : 'text-subtle'"
        class="w-full text-right text-xs"
      >
        {{ sharing.state.value.problem ?? SHARE_SELECTION_PROBLEMS[problem!] }}
      </p>
      <button
        type="button"
        class="min-h-10 rounded-field bg-field-line px-4 text-sm font-medium text-heading hover:bg-tile focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        @click="isOpen = false"
      >
        {{ SHARE_CANCEL }}
      </button>
      <button
        type="submit"
        form="share-selection"
        :disabled="Boolean(problem) || isSaving"
        class="min-h-10 rounded-field bg-brand px-5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
      >
        {{ isSaving ? SHARE_SELECTION_SAVING : SHARE_SELECTION_SAVE }}
      </button>
    </template>

    <LayoutConfirmSheet
      ref="confirm"
      :title="SHARE_SELECTION_DELETE_QUESTION(selection?.name ?? '')"
      :message="SHARE_SELECTION_DELETE_HINT"
      :confirm-label="SHARE_SELECTION_DELETE"
      @confirm="remove"
    />
  </VaultSheet>
</template>
