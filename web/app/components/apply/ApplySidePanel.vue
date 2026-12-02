<script setup lang="ts">
import type { ApplyStepId } from '~/types/apply';
import type { PlanStepStatus } from '~/types/plan';

// The panel on the left of the cv maker, in the shape of the chat panel: on top the steps of this application as a
// timeline (iOS: Ontwerp, Inhoud, Schrijven), under it what was said and done in this sitting as small bubbles. On a
// narrow screen it is a drawer.
const emit = defineEmits<{ step: [id: ApplyStepId] }>();
const isOpen = defineModel<boolean>('open', { required: true });

const studio = useApplicationStudio();
const scroller = useTemplateRef<HTMLElement>('scrollerRef');
const aside = useTemplateRef<HTMLElement>('asideRef');

const state = computed(() => studio.state.value);
const draft = computed(() => studio.draft.value);
const shownEntries = computed(() => (draft.value ? applyVisibleSections(draft.value.cv).flatMap((section) => section.entries.filter((entry) => entry.isVisible)).length : 0));

const steps = computed<{ id: ApplyStepId; title: string; summary: string; status: PlanStepStatus }[]>(() => {
  const isKept = state.value.isKept;
  const stage = state.value.stage;
  const pastDesign = isKept || stage === 'start';
  return [
    { id: 'design', title: APPLY_STEPS[0]!, summary: pastDesign && draft.value ? APPLY_TEMPLATE_NAMES[draft.value.template] : APPLY_STEP_DESIGN_TODO, status: pastDesign ? 'done' : 'active' },
    { id: 'content', title: APPLY_STEPS[1]!, summary: pastDesign ? applyStepContent(shownEntries.value) : APPLY_STEP_CONTENT_TODO, status: isKept ? 'done' : pastDesign ? 'active' : 'upcoming' },
    { id: 'writing', title: APPLY_STEPS[2]!, summary: isKept ? APPLY_STEP_WRITING : APPLY_STEP_WRITING_TODO, status: isKept ? 'active' : 'upcoming' },
  ];
});
const backLink = computed(() => (state.value.isKept && draft.value ? { to: applyRoute(draft.value.vacancy.id), title: APPLY_TO_APPLICATION } : { to: APPLY_LIST_ROUTE, title: APPLY_APPLICATIONS_TITLE }));

function choose(id: ApplyStepId) {
  isOpen.value = false;
  emit('step', id);
}

// The newest bubble stays in view.
watch(() => state.value.messages.length, async () => {
  await nextTick();
  scroller.value?.scrollTo({ top: scroller.value.scrollHeight });
});
watch(isOpen, async (open) => {
  if (!open) return;
  await nextTick();
  aside.value?.querySelector<HTMLElement>('button, a')?.focus();
});
</script>

<template>
  <div class="contents">
    <Transition name="motion-fade">
      <div v-if="isOpen" class="fixed inset-0 z-30 bg-ink/40 md:hidden" aria-hidden="true" @click="isOpen = false" />
    </Transition>
    <aside
      ref="asideRef"
      :aria-label="APPLY_STEPS_LABEL"
      :class="isOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full'"
      class="quiet-scroll z-40 flex w-66.5 shrink-0 flex-col border-r border-rail-line bg-sidebar transition-transform duration-(--duration-spring) ease-(--ease-out-ui) motion-reduce:transition-none max-md:fixed max-md:inset-y-0 max-md:left-0"
      @keydown.esc="isOpen = false"
    >
      <div class="shrink-0 border-b border-rail-line pb-4 pl-5 pr-5.25 pt-4.75">
        <div class="flex items-center justify-between">
          <!-- Back, in the place of the pill to the chats in a plan's chat. -->
          <NuxtLink
            :to="backLink.to"
            class="flex h-6.5 items-center gap-2.5 rounded-pill px-2 font-heading text-pill font-semibold text-heading hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand"
          >
            <PaveAssetIcon name="IconArrowLeft" class="size-3" />
            {{ backLink.title }}
          </NuxtLink>
          <button type="button" class="flex size-6 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-brand md:hidden" @click="isOpen = false">
            <PaveAssetIcon name="IconXMark" class="size-3.5 text-brand" />
            <span class="sr-only">{{ APPLY_CLOSE_SIDE }}</span>
          </button>
        </div>
        <ol class="mt-4 flex flex-col" :aria-label="APPLY_STEPS_LABEL">
          <li v-for="(step, index) in steps" :key="step.id" class="relative pb-5 last:pb-0">
            <!-- The line to the next step: green after a step that is done. -->
            <span v-if="index < steps.length - 1" :class="step.status === 'done' ? 'bg-brand' : 'bg-rail-line'" class="absolute bottom-1 left-2.5 top-6.5 w-px" aria-hidden="true" />
            <button
              type="button"
              :disabled="step.status === 'upcoming'"
              :aria-current="step.status === 'active' ? 'step' : undefined"
              class="relative flex w-full items-start gap-3.5 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand enabled:hover:bg-tint"
              @click="choose(step.id)"
            >
              <PlanStepMark :status="step.status" class="mt-0.5" />
              <span class="flex min-w-0 flex-col font-step">
                <span :class="step.status === 'upcoming' ? 'text-subtle' : 'text-heading'" class="text-sm font-semibold">{{ step.title }}</span>
                <span class="break-words text-xs text-subtle">{{ step.summary }}</span>
              </span>
            </button>
          </li>
        </ol>
      </div>

      <div ref="scrollerRef" class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4.75 pb-4">
        <ol class="mt-auto flex flex-col gap-1.5 pt-4" :aria-label="APPLY_CONVERSATION_LABEL">
          <li v-for="message in state.messages" :key="message.id" :class="message.fromUser ? 'items-end' : 'items-start'" class="flex flex-col">
            <p v-if="message.fromUser" class="max-w-52.75 whitespace-pre-wrap break-words rounded-xl bg-bubble px-3.25 py-3 text-xs font-semibold text-heading">
              <span class="sr-only">Jij:</span>
              {{ message.text }}
            </p>
            <p v-else class="flex max-w-52.75 gap-2 whitespace-pre-wrap break-words rounded-xl bg-tint px-3.25 py-3.5 text-xs font-semibold text-brand">
              <AylaSlashIcon :blocks="4" class="h-3.25 w-2 shrink-0" />
              <span class="sr-only">{{ AYLA_NAME }}:</span>
              <span class="min-w-0">{{ message.text }}</span>
            </p>
          </li>
        </ol>
      </div>
    </aside>
  </div>
</template>
