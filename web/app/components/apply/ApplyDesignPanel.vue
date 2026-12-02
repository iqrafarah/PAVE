<script setup lang="ts">
import type { ApplyPalette } from '~/types/apply';

// How it looks: the design, its colours, the photo, and which parts of the CV show in which order (iOS
// ApplicationDesignPanel).
const studio = useApplicationStudio();
const account = useAccount();
const ids = { template: useId(), color: useId(), sections: useId() };

const draft = computed(() => studio.draft.value!);
const photo = computed(() => account.state.value.avatarUrl);
const showsPhoto = computed({
  get: () => draft.value.showsPhoto && Boolean(photo.value),
  set: (value: boolean) => studio.update((current) => (current.showsPhoto = value)),
});
const showsVerified = computed({
  get: () => applyMarksVerified(draft.value),
  set: (value: boolean) => studio.update((current) => (current.showsVerified = value)),
});

function setPalette(palette: ApplyPalette) {
  studio.update((current) => (current.palette = palette));
}

function setSectionVisible(index: number, isVisible: boolean) {
  studio.update((current) => {
    const section = current.cv.sections[index];
    if (section) section.isVisible = isVisible;
  });
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section class="flex flex-col gap-2.5">
      <h3 :id="ids.template" class="text-sm font-semibold text-heading">{{ APPLY_TEMPLATES_TITLE }}</h3>
      <div role="radiogroup" :aria-labelledby="ids.template" class="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-3">
        <button
          v-for="template in APPLY_TEMPLATES"
          :key="template"
          type="button"
          role="radio"
          :aria-checked="draft.template === template"
          :class="draft.template === template ? 'border-brand ring-2 ring-brand' : 'border-card-line hover:bg-surface'"
          class="flex flex-col gap-1.5 rounded-xl border bg-white p-1.5 text-center text-xs font-semibold text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="studio.choose(template)"
        >
          <ApplyPagePreview :draft="studio.preview(template)!" document="cv" :photo="photo" :verified="studio.verified.value" />
          {{ APPLY_TEMPLATE_NAMES[template] }}
        </button>
      </div>
    </section>

    <section class="flex flex-col gap-2.5">
      <h3 :id="ids.color" class="text-sm font-semibold text-heading">{{ APPLY_COLOR }}</h3>
      <div role="radiogroup" :aria-labelledby="ids.color" class="flex flex-wrap gap-2">
        <button
          v-for="palette in APPLY_PALETTES"
          :key="palette"
          type="button"
          role="radio"
          :aria-checked="draft.palette === palette"
          :aria-label="APPLY_PALETTE_NAMES[palette]"
          :title="APPLY_PALETTE_NAMES[palette]"
          :class="draft.palette === palette ? 'ring-2 ring-brand ring-offset-2' : ''"
          class="flex h-9 w-13 overflow-hidden rounded-lg border border-card-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="setPalette(palette)"
        >
          <!-- A palette as its dark, its colour and its soft tint side by side. -->
          <span class="flex-1" :style="{ background: APPLY_PALETTE_COLORS[palette].dark }" />
          <span class="flex-1" :style="{ background: APPLY_PALETTE_COLORS[palette].accent }" />
          <span class="flex-1" :style="{ background: APPLY_PALETTE_COLORS[palette].tint }" />
        </button>
      </div>
    </section>

    <div class="flex flex-col gap-1">
      <SettingsSwitch v-model="showsPhoto" :title="APPLY_PHOTO" :class="photo ? '' : 'pointer-events-none opacity-60'" :inert="!photo" />
      <p v-if="!photo" class="text-xs text-subtle">{{ APPLY_PHOTO_MISSING }}</p>
    </div>

    <template v-if="studio.state.value.document === 'cv'">
      <div class="flex flex-col gap-1">
        <SettingsSwitch v-model="showsVerified" :title="APPLY_SHOW_VERIFIED" />
        <p class="text-xs text-subtle">{{ studio.verified.value.size ? APPLY_SHOW_VERIFIED_HINT : APPLY_NOTHING_VERIFIED }}</p>
      </div>

      <section class="flex flex-col gap-2.5">
        <h3 :id="ids.sections" class="text-sm font-semibold text-heading">{{ APPLY_SECTIONS }}</h3>
        <ul :aria-labelledby="ids.sections" :class="APPLY_CARD" class="divide-y divide-card-line">
          <li v-for="(section, index) in draft.cv.sections" :key="section.kind" class="flex items-center gap-2 px-3 py-1.5">
            <label class="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input type="checkbox" class="size-5 shrink-0 accent-brand" :checked="section.isVisible" @change="setSectionVisible(index, ($event.target as HTMLInputElement).checked)" />
              <span class="flex min-w-0 flex-col">
                <span class="text-sm font-semibold text-heading">{{ APPLY_SECTION_NAMES[section.kind] }}</span>
                <span class="text-xs text-subtle">{{ section.entries.length }}</span>
              </span>
            </label>
            <button
              type="button"
              :disabled="index === 0"
              :aria-label="`${APPLY_SECTION_NAMES[section.kind]}: ${APPLY_MOVE_UP}`"
              class="flex size-9 items-center justify-center rounded-field text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-30"
              @click="studio.moveSection(index, -1)"
            >
              <PaveAssetIcon name="IconChevronDown" class="size-3 rotate-180" />
            </button>
            <button
              type="button"
              :disabled="index === draft.cv.sections.length - 1"
              :aria-label="`${APPLY_SECTION_NAMES[section.kind]}: ${APPLY_MOVE_DOWN}`"
              class="flex size-9 items-center justify-center rounded-field text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-30"
              @click="studio.moveSection(index, 1)"
            >
              <PaveAssetIcon name="IconChevronDown" class="size-3" />
            </button>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
