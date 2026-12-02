<script setup lang="ts">
import type { CompassSkill } from '~/utils/vacancies/skillCompass';

// What you can do with a skill you still miss (iOS SkillCompassView.actions): put it in a plan as a step, in one you
// have or in a new one, or ask Ayla how to get it.
const props = defineProps<{
  skill: CompassSkill;
  isProminent?: boolean;
  canAsk: boolean;
}>();

const emit = defineEmits<{
  ask: [];
}>();

const plans = usePlans();
const isChoosing = ref(false);
const isAdded = ref(false);
const isBusy = ref(false);
const problem = ref<string | null>(null);
const menuId = useId();

const canPlan = computed(() => plans.state.value.status === 'ready');
const step = computed(() => ({
  title: compassStep(props.skill.name),
  summary: compassStepSummary(props.skill.vacancies.length),
  kind: 'action',
}));

async function finish(isDone: boolean) {
  isBusy.value = false;
  isChoosing.value = false;
  isAdded.value = isDone;
  problem.value = isDone ? null : COMPASS_PLAN_FAILED;
}

async function addTo(planId: string) {
  if (isBusy.value) return;
  isBusy.value = true;
  finish(await plans.addPlanSteps(planId, [step.value]));
}

async function newPlan() {
  if (isBusy.value) return;
  isBusy.value = true;
  const made = await plans.create(compassPlanName(props.skill.name), step.value.summary, {
    id: 'skill',
    name: compassPlanName(props.skill.name),
    summary: '',
    goal: step.value.summary,
    steps: [
      step.value,
      { title: COMPASS_EVIDENCE_STEP, summary: COMPASS_EVIDENCE_STEP_SUMMARY, kind: 'evidence' },
      { title: COMPASS_VERIFY_STEP, summary: COMPASS_VERIFY_STEP_SUMMARY, kind: 'verification' },
    ],
  });
  finish(Boolean(made));
}

const chip = 'inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70';
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap gap-2">
      <button
        v-if="canPlan"
        type="button"
        :disabled="isAdded || isBusy"
        :aria-expanded="isChoosing"
        :aria-controls="menuId"
        :class="[chip, isProminent ? 'bg-brand text-white hover:bg-ink' : 'bg-tint text-brand hover:bg-brand-soft']"
        @click="isChoosing = !isChoosing"
      >
        <PaveAssetIcon :name="isAdded ? 'IconCheckCircleSolid' : 'IconMapSolid'" class="size-4" />
        {{ isAdded ? COMPASS_ADDED : COMPASS_TO_PLAN }}
      </button>
      <button v-if="canAsk" type="button" :class="[chip, 'bg-tint text-brand hover:bg-brand-soft']" @click="emit('ask')">
        <LayoutAylaGlyph class="h-3.5 w-3" />
        {{ COMPASS_ASK }}
      </button>
    </div>
    <ul v-if="isChoosing" :id="menuId" class="flex flex-col rounded-xl border border-card-line bg-white p-1">
      <li v-for="plan in plans.activePlans.value" :key="plan.id">
        <button
          type="button"
          :disabled="isBusy"
          class="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-heading hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          @click="addTo(plan.id)"
        >
          <PaveAssetIcon name="IconMapSolid" class="size-4 text-brand" />
          <span translate="no" class="truncate">{{ plan.name }}</span>
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="isBusy"
          class="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-heading hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          @click="newPlan"
        >
          <PaveAssetIcon name="IconPlusCircleSolid" class="size-4 text-brand" />
          {{ COMPASS_NEW_PLAN }}
        </button>
      </li>
    </ul>
    <p v-if="problem" role="alert" class="text-xs text-status-rejected">{{ problem }}</p>
  </div>
</template>
