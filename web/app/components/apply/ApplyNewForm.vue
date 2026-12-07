<script setup lang="ts">
import type { ApplyOwnApplication, ApplyVacancy } from '~/types/apply';

// Applying somewhere PAVE did not find: a vacancy from elsewhere, or an open application to a company. Only the company
// is needed; the designs come next, as from a vacancy (iOS ApplicationNewSheet).
const props = defineProps<{
  // Filled in already, such as when Ayla heard a name PAVE did not know.
  company?: string;
}>();
const emit = defineEmits<{ start: [vacancy: ApplyVacancy] }>();

const own = reactive<ApplyOwnApplication>({ company: props.company ?? '', title: '', city: '', link: '', text: '' });
const hasTried = ref(false);
const leftLink = ref(false);
const form = useTemplateRef<HTMLFormElement>('formRef');

const problem = computed(() => applyOwnProblem(own));
const companyProblem = computed(() => (hasTried.value && problem.value === 'noCompany' ? APPLY_OWN_COMPANY_MISSING : null));
const linkProblem = computed(() => ((hasTried.value || leftLink.value) && own.link.trim() && applyOwnProblem({ ...own, company: 'x' }) === 'badLink' ? APPLY_OWN_LINK_BAD : null));

async function start() {
  hasTried.value = true;
  if (problem.value) {
    await nextTick();
    form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  emit('start', applyOwnVacancy(own));
}
</script>

<template>
  <form ref="formRef" class="mx-auto flex w-full max-w-140 flex-col gap-5" novalidate @submit.prevent="start">
    <p class="text-sm text-subtle">{{ APPLY_NEW_INTRO }}</p>
    <ApplyField v-model="own.company" :label="APPLY_OWN_COMPANY" :placeholder="APPLY_OWN_COMPANY_PROMPT" :problem="companyProblem" autocomplete="organization" :maxlength="200" is-required />
    <ApplyField v-model="own.title" :label="APPLY_OWN_TITLE" :placeholder="APPLY_OWN_TITLE_PROMPT" autocomplete="organization-title" :maxlength="200" />
    <ApplyField v-model="own.city" :label="APPLY_OWN_CITY" :placeholder="APPLY_OWN_CITY_PROMPT" autocomplete="address-level2" :maxlength="200" />
    <ApplyField v-model="own.link" :label="APPLY_OWN_LINK" :placeholder="APPLY_OWN_LINK_PROMPT" :problem="linkProblem" type="url" autocomplete="off" @blur="leftLink = true" />
    <ApplyField v-model="own.text" :label="APPLY_OWN_TEXT" :placeholder="APPLY_OWN_TEXT_PROMPT" :note="APPLY_OWN_TEXT_NOTE" :rows="6" :maxlength="2000" />
    <button type="submit" :class="APPLY_PRIMARY_BUTTON">{{ APPLY_OWN_START }}</button>
  </form>
</template>
