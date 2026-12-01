<script setup lang="ts">
import type { ApplyBlock, ApplyCv, ApplyEntry, ApplyLetter } from '~/types/apply';

// Changing the chosen block by hand, with Ayla's help on running text (iOS ApplicationBlockEditor).
const props = defineProps<{ block: ApplyBlock }>();

type EntryText = 'title' | 'organisation' | 'period' | 'description';

const studio = useApplicationStudio();
const confirm = useTemplateRef<{ open: () => void }>('confirmRef');

const draft = computed(() => studio.draft.value!);
const entry = computed(() => (props.block.kind === 'entry' ? studio.entry(props.block.id) : null));
const paragraph = computed(() => {
  const block = props.block;
  return block.kind === 'paragraph' ? (draft.value.letter.paragraphs.find((candidate) => candidate.id === block.id) ?? null) : null;
});
const paragraphNumber = computed(() => draft.value.letter.paragraphs.findIndex((candidate) => candidate.id === paragraph.value?.id) + 1);
// A block of one field has that field's name already; a heading on top would say it twice.
const heading = computed(() => {
  if (props.block.kind === 'personal') return APPLY_PERSONAL;
  if (props.block.kind === 'closing') return APPLY_CLOSING_LINE;
  return props.block.kind === 'entry' ? entry.value?.title || APPLY_ENTRY_TITLE : null;
});

const cvText = (key: keyof Pick<ApplyCv, 'name' | 'headline' | 'email' | 'phone' | 'city' | 'profile'>) =>
  computed({ get: () => draft.value.cv[key], set: (value: string) => studio.update((current) => (current.cv[key] = value), true) });
const letterText = (key: keyof Pick<ApplyLetter, 'salutation' | 'closing' | 'signature'>) =>
  computed({ get: () => draft.value.letter[key], set: (value: string) => studio.update((current) => (current.letter[key] = value), true) });
const entryText = (key: EntryText) =>
  computed({
    get: () => entry.value?.[key] ?? '',
    set: (value: string) => {
      if (entry.value) studio.updateEntry(entry.value.id, (current: ApplyEntry) => (current[key] = value), true);
    },
  });

const fields = {
  name: cvText('name'), headline: cvText('headline'), email: cvText('email'), phone: cvText('phone'), city: cvText('city'), profile: cvText('profile'),
  salutation: letterText('salutation'), closing: letterText('closing'), signature: letterText('signature'),
  title: entryText('title'), organisation: entryText('organisation'), period: entryText('period'), description: entryText('description'),
};
const skills = computed({
  get: () => draft.value.cv.skills.join('\n'),
  set: (value: string) => studio.update((current) => (current.cv.skills = value.split('\n').map((skill) => skill.trim()).filter(Boolean)), true),
});
// While typing, a line that is still empty must stay: the list on the CV is cleaned, the field is not.
const skillsText = ref(skills.value);
watch(skillsText, (value) => (skills.value = value));
const paragraphText = computed({
  get: () => paragraph.value?.text ?? '',
  set: (value: string) =>
    studio.update((current) => {
      const found = current.letter.paragraphs.find((candidate) => candidate.id === paragraph.value?.id);
      if (found) found.text = value;
    }, true),
});
const showsEntry = computed({
  get: () => entry.value?.isVisible ?? true,
  set: (value: boolean) => {
    if (entry.value) studio.updateEntry(entry.value.id, (current) => (current.isVisible = value));
  },
});
</script>

<template>
  <div class="flex flex-col gap-4.5">
    <h3 v-if="heading" class="break-words text-base font-semibold text-heading">{{ heading }}</h3>

    <template v-if="block.kind === 'personal'">
      <ApplyField v-model="fields.name.value" :label="APPLY_NAME" autocomplete="name" />
      <ApplyField v-model="fields.headline.value" :label="APPLY_HEADLINE" :placeholder="APPLY_HEADLINE_HINT" />
      <ApplyField v-model="fields.email.value" :label="APPLY_EMAIL" type="email" autocomplete="email" />
      <ApplyField v-model="fields.phone.value" :label="APPLY_PHONE" type="tel" autocomplete="tel" />
      <ApplyField v-model="fields.city.value" :label="APPLY_CITY" autocomplete="address-level2" />
    </template>

    <template v-else-if="block.kind === 'profile'">
      <ApplyField v-model="fields.profile.value" :label="APPLY_PROFILE_HEADING" :placeholder="APPLY_PROFILE_HINT" :rows="7" />
      <ApplyRewriteBar :block="block" />
    </template>

    <template v-else-if="block.kind === 'entry' && entry">
      <ApplySourceRow :item="studio.item(entry.sourceItemID)" />
      <ApplyField v-model="fields.title.value" :label="APPLY_ENTRY_TITLE" />
      <ApplyField v-model="fields.organisation.value" :label="APPLY_ENTRY_ORGANISATION" />
      <ApplyField v-model="fields.period.value" :label="APPLY_ENTRY_PERIOD" />
      <ApplyField v-model="fields.description.value" :label="APPLY_ENTRY_DESCRIPTION" :rows="6" />
      <SettingsSwitch v-model="showsEntry" :title="APPLY_SHOW_ON_CV" />
    </template>

    <ApplyField v-else-if="block.kind === 'skills'" v-model="skillsText" :label="APPLY_SKILLS_HEADING" :note="APPLY_SKILLS_HINT" :rows="8" />

    <ApplyField v-else-if="block.kind === 'salutation'" v-model="fields.salutation.value" :label="APPLY_SALUTATION" />

    <template v-else-if="block.kind === 'paragraph' && paragraph">
      <ApplyField v-model="paragraphText" :label="`${APPLY_PARAGRAPH} ${paragraphNumber}`" :placeholder="applyParagraphHint(paragraphNumber - 1)" :rows="8" />
      <ApplySourceRow v-for="source in paragraph.sourceItemIDs" :key="source" :item="studio.item(source)" />
      <ApplyRewriteBar :block="block" />
      <button type="button" class="min-h-10 self-start rounded-field px-2 text-sm font-semibold text-danger hover:bg-status-rejected-surface focus-visible:outline-2 focus-visible:outline-brand" @click="confirm?.open()">
        {{ APPLY_REMOVE_PARAGRAPH }}
      </button>
      <LayoutConfirmSheet ref="confirmRef" :title="APPLY_REMOVE_PARAGRAPH_QUESTION" :confirm-label="APPLY_REMOVE_PARAGRAPH" :cancel-label="APPLY_CANCEL" @confirm="studio.removeParagraph(paragraph.id)" />
    </template>

    <template v-else-if="block.kind === 'closing'">
      <ApplyField v-model="fields.closing.value" :label="APPLY_CLOSING_LINE" />
      <ApplyField v-model="fields.signature.value" :label="APPLY_SIGNATURE" />
    </template>
  </div>
</template>
