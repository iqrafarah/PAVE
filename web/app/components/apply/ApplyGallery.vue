<script setup lang="ts">
import type { ApplyTemplate, ApplyTemplateStyle } from '~/types/apply';

// The first step: designs to choose from, already filled with your own data, filtered by kind (iOS
// ApplicationGalleryView and ApplicationGalleryCard).
type Filter = 'all' | 'photo' | ApplyTemplateStyle;

const emit = defineEmits<{ choose: [template: ApplyTemplate] }>();

const studio = useApplicationStudio();
const account = useAccount();
const filter = ref<Filter>('all');
const chosen = ref<ApplyTemplate | null>(null);
const filterId = useId();

const filters: { id: Filter; title: string }[] = [
  { id: 'all', title: APPLY_ALL_DESIGNS },
  { id: 'photo', title: APPLY_WITH_PHOTO },
  ...APPLY_TEMPLATE_STYLES.map((style) => ({ id: style, title: APPLY_STYLE_NAMES[style] })),
];

const shown = computed(() =>
  APPLY_TEMPLATES.filter((template) => {
    if (filter.value === 'all') return true;
    if (filter.value === 'photo') return applyTemplateHasPhoto(template);
    return APPLY_TEMPLATE_KINDS[template].includes(filter.value);
  }).flatMap((template) => {
    const draft = studio.preview(template);
    return draft ? [{ template, draft }] : [];
  }),
);

function setFilter(next: Filter) {
  filter.value = next;
  if (chosen.value && !shown.value.some((design) => design.template === chosen.value)) chosen.value = null;
}
</script>

<template>
  <div v-if="studio.draft.value" class="mx-auto flex w-full max-w-275 flex-col gap-4.5">
    <div class="flex flex-col gap-1.5">
      <h2 class="font-heading text-xl font-semibold text-heading">{{ APPLY_CHOOSE_DESIGN }}</h2>
      <p class="text-sm font-medium text-subtle">{{ applyChooseDesignHint(studio.draft.value.vacancy) }}</p>
    </div>

    <div role="group" :aria-labelledby="filterId" class="flex flex-wrap gap-2">
      <span :id="filterId" class="sr-only">{{ APPLY_DESIGN }}</span>
      <button v-for="option in filters" :key="option.id" type="button" :aria-pressed="filter === option.id" :class="applyChip(filter === option.id)" @click="setFilter(option.id)">
        {{ option.title }}
      </button>
    </div>

    <ul class="grid grid-cols-2 gap-3.5 pb-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      <li v-for="design in shown" :key="design.template">
        <button
          type="button"
          :aria-pressed="chosen === design.template"
          :class="chosen === design.template ? 'border-brand ring-2 ring-brand' : 'border-card-line hover:bg-surface'"
          class="flex w-full flex-col gap-2.5 rounded-2xl border bg-white p-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          @click="chosen = design.template"
          @dblclick="emit('choose', design.template)"
        >
          <!-- The CV with its letter just behind it. -->
          <span class="relative block pr-3 pt-2.5">
            <span class="absolute left-3 right-0 top-0 block opacity-90"><ApplyPagePreview :draft="design.draft" document="letter" /></span>
            <span class="relative block"><ApplyPagePreview :draft="design.draft" document="cv" :photo="account.state.value.avatarUrl" :verified="studio.verified.value" /></span>
          </span>
          <span class="flex flex-col gap-0.5">
            <span :class="chosen === design.template ? 'text-brand' : 'text-heading'" class="text-sm font-semibold">{{ APPLY_TEMPLATE_NAMES[design.template] }}</span>
            <span class="truncate text-xs text-subtle">{{ APPLY_TEMPLATE_KINDS[design.template].map((kind) => APPLY_STYLE_NAMES[kind]).join(', ') }}</span>
          </span>
        </button>
      </li>
    </ul>

    <div v-if="chosen" class="pointer-events-none sticky bottom-0 z-20 flex justify-center pb-5 pt-2">
      <button type="button" :class="APPLY_PRIMARY_BUTTON" class="pointer-events-auto w-full max-w-105 shadow-modal" @click="emit('choose', chosen)">{{ applyUseDesign(chosen) }}</button>
    </div>
  </div>
</template>
