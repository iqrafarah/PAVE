<script setup lang="ts">
import type { Vacancy } from '~/types/ayla';
import type { VacancyPick } from '~/composables/vacancies/useVacancyChat';

// In the strip above Ayla's field while this chat has vacancies (Figma Vacatureoverzicht): how many she found, or the
// one you opened, with the next steps. With one vacancy, or one open, a button does it at once; with more, the next
// card you click is the one.
const vacancyChat = useVacancyChat();
const plans = usePlans();
const { apply } = useVacancyApply();
const { vacancies, opened } = useChatVacancies();
const isBusy = ref(false);

const target = computed<Vacancy | null>(() => opened.value ?? (vacancies.value.length === 1 ? vacancies.value[0] ?? null : null));
const picking = computed(() => vacancyChat.state.value.picking);
const label = computed(() => {
  if (picking.value === 'plan') return VACANCY_TRAY_PICK_PLAN;
  if (picking.value === 'apply') return VACANCY_TRAY_PICK_APPLY;
  return opened.value ? opened.value.title : vacancyTrayCount(vacancies.value.length);
});

async function start(kind: VacancyPick) {
  const vacancy = target.value;
  if (!vacancy) {
    vacancyChat.state.value.picking = kind;
    return;
  }
  if (kind === 'apply') return apply(vacancy);
  if (isBusy.value) return;
  isBusy.value = true;
  const plan = plans.planForVacancy(vacancy.id) ?? (await plans.planVacancy(vacancy));
  isBusy.value = false;
  if (plan) await navigateTo({ path: '/plan', query: { plan: plan.id } });
}

onMounted(() => {
  if (plans.state.value.status === 'idle') plans.load(true);
});
</script>

<template>
  <div v-if="vacancies.length" class="flex w-full min-w-0 items-center gap-3">
    <span class="flex min-w-16 items-center gap-1.75 font-heading text-xs font-semibold text-heading" aria-live="polite">
      <PaveAssetIcon name="IconBriefcaseSolid" class="size-4.5 text-brand" />
      <span class="truncate">{{ label }}</span>
    </span>
    <span class="ml-auto flex shrink-0 items-center gap-1">
      <button
        v-if="picking"
        type="button"
        class="flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-heading hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand"
        @click="vacancyChat.state.value.picking = null"
      >
        <PaveAssetIcon name="IconXMark" class="size-3.5" />
        {{ VACANCY_TRAY_CANCEL }}
      </button>
      <template v-else>
        <button
          type="button"
          :disabled="isBusy"
          class="flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-heading hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
          :aria-label="VACANCY_TRAY_PLAN"
          @click="start('plan')"
        >
          <PaveAssetIcon name="IconMapSolid" class="size-4 text-brand" />
          <span class="max-sm:sr-only">{{ VACANCY_TRAY_PLAN }}</span>
        </button>
        <button
          type="button"
          class="flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-heading hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand"
          :aria-label="VACANCY_TRAY_APPLY"
          @click="start('apply')"
        >
          <PaveAssetIcon name="IconDocumentTextSolid" class="size-4 text-brand" />
          <span class="max-sm:sr-only">{{ VACANCY_TRAY_APPLY }}</span>
        </button>
      </template>
    </span>
  </div>
</template>
