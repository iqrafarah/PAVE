<script setup lang="ts">
import type { AylaActionResult, AylaEducation } from '~/types/ayla';

// The studies and courses under Ayla's answer (iOS EducationResults), one card each, with what to check on the
// school's own site. A study goes into the plan of this chat as a step, or becomes a plan of its own.
const props = defineProps<{
  educations: AylaEducation[];
  conversationId: string | null;
}>();

const plans = usePlans();
const conversation = useAylaConversation();
const aylaActions = useAylaActions();
const busyId = ref<string | null>(null);
const stagger = useStagger();
const notice = ref<string | null>(null);
const hasFailed = ref(false);

const chatPlan = computed(() => plans.planOfConversation(props.conversationId) ?? null);

function isInPlan(education: AylaEducation) {
  return plans.state.value.plans.some((plan) => plan.steps.some((step) => step.metadata[EDUCATION_ID_KEY] === education.id));
}

async function putInPlan(education: AylaEducation) {
  if (busyId.value) return;
  busyId.value = education.id;
  notice.value = null;
  hasFailed.value = false;
  const plan = chatPlan.value;
  // What came of it goes to Ayla as a round of her own (as after her actions), so she says the plan is ready, names
  // the step of now and offers help with it, instead of the chat stopping here.
  let done: AylaActionResult | null = null;
  if (plan) {
    const isSaved = await plans.addPlanSteps(plan.id, [educationPlanStep(education)]);
    notice.value = isSaved ? EDUCATION_ADDED_TO(plan.name) : PLAN_SAVE_FAILED;
    hasFailed.value = !isSaved;
    if (isSaved) done = { do: 'addPlanStep', ok: true, said: EDUCATION_CARD_STEP_RESULT(education, plan.name) };
  } else {
    const made = await plans.createForChat(education.name, educationPlanGoal(education), educationPlanSteps(education), props.conversationId);
    notice.value = made ? EDUCATION_PLAN_MADE(made.name) : PLAN_SAVE_FAILED;
    hasFailed.value = !made;
    if (made) done = { do: 'workOnPlan', ok: true, said: EDUCATION_CARD_PLAN_RESULT(education, made.name) };
  }
  busyId.value = null;
  if (done) await conversation.continueAfter([done], null, aylaActions.appState(props.conversationId));
}

onMounted(() => {
  if (plans.state.value.status === 'idle') plans.load(true);
});
</script>

<template>
  <section class="flex flex-col gap-3" :aria-label="EDUCATION_FOUND(educations.length)">
    <h2 class="text-sm font-medium text-muted">{{ EDUCATION_FOUND(educations.length) }}</h2>
    <TransitionGroup
      tag="ul"
      name="motion-cards"
      appear
      class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      @before-enter="stagger.onBeforeEnter"
      @after-enter="stagger.onAfterEnter"
    >
      <li v-for="education in educations" :key="education.id">
        <AylaEducationCard
          :education="education"
          :is-in-plan="isInPlan(education)"
          :has-plan="Boolean(chatPlan)"
          :is-busy="busyId !== null"
          @plan="putInPlan(education)"
        />
      </li>
    </TransitionGroup>
    <p v-if="notice" role="status" class="text-sm font-medium" :class="hasFailed ? 'text-danger' : 'text-brand'">{{ notice }}</p>
    <p class="text-sm text-muted">{{ EDUCATION_CHECK_ON_SITE }}</p>
  </section>
</template>
