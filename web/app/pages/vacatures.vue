<script setup lang="ts">
import type { Vacancy, VacancyTask } from '~/types/ayla';
import type { VacancyTab } from '~/utils/vacancies/vacancy';

// Vacatures (iOS VacanciesScreen): what Ayla found last, what you kept, and your applications, each a tab. A vacancy
// opens on the same page (?vacature=…), where the cards were, so the back button closes it; asking Ayla or practising
// goes on in the chat.
useHead({ title: `${VACANCIES_TITLE} - PAVE` });
definePageMeta({ showsChats: true });
useScreenChat();

const TAB_KEY = 'tab';
const COMPASS_KEY = 'toon';
const COMPASS_VALUE = 'werkgevers-vragen';
const TABS: VacancyTab[] = ['found', 'saved', 'applications'];
const TAB_NAMES: Record<VacancyTab, string> = { found: 'gevonden', saved: 'bewaard', applications: 'sollicitaties' };

const route = useRoute();
const router = useRouter();
const found = useFoundVacancies();
const saved = useSavedVacancies();
const applied = useApplicationVacancies();
const applications = useApplications();
const vault = useVault();
const vacancyChat = useVacancyChat();
const { openId, open } = useOpenVacancy();
const { apply } = useVacancyApply();
const listRef = useTemplateRef<{ tintOf: (vacancy: Vacancy) => string | undefined }>('list');

const tab = computed<VacancyTab>({
  get: () => TABS.find((entry) => TAB_NAMES[entry] === route.query[TAB_KEY]) ?? 'found',
  set: (value) => {
    const query = { ...route.query };
    if (value === 'found') delete query[TAB_KEY];
    else query[TAB_KEY] = TAB_NAMES[value];
    router.replace({ query });
  },
});
const showsCompass = computed(() => route.query[COMPASS_KEY] === COMPASS_VALUE);

const foundVacancies = computed(() => found.state.value.vacancies);
const tabVacancies = computed(() => (tab.value === 'saved' ? saved.vacancies.value : tab.value === 'found' ? foundVacancies.value : []));
const everyVacancy = computed(() => uniqueVacancies([...saved.vacancies.value, ...applied.vacancies.value, ...foundVacancies.value]));
const opened = computed(() => everyVacancy.value.find((vacancy) => vacancy.id === openId.value) ?? null);
const compass = computed(() => buildSkillCompass(everyVacancy.value, vault.state.value.items));

const status = computed(() => (tab.value === 'saved' ? saved.state.value.status : found.state.value.status));
const isLoading = computed(() => status.value === 'idle' || status.value === 'loading');
const isOpening = computed(() => {
  if (!openId.value || opened.value) return false;
  return [found.state.value.status, saved.state.value.status].some((entry) => entry === 'idle' || entry === 'loading');
});

/** A question about a vacancy Ayla found goes on in the chat she found it in; any other starts a new chat. */
function chatOf(vacancy: Vacancy) {
  return foundVacancies.value.some((entry) => entry.id === vacancy.id) ? found.state.value.conversationId : null;
}

function runTask(task: Exclude<VacancyTask, 'compare'>, vacancy: Vacancy) {
  if (task === 'prepare') apply(vacancy);
  else vacancyChat.runTask(task, [vacancy], chatOf(vacancy));
}

function showCompass(isShown: boolean) {
  const query = { ...route.query };
  if (isShown) query[COMPASS_KEY] = COMPASS_VALUE;
  else delete query[COMPASS_KEY];
  router.push({ query });
}

function load() {
  found.load();
  saved.load(true);
  applied.load();
  applications.load();
}

// The vacancy that is open goes along with a question typed in Ayla's field here, so "past deze bij mij?" is about it.
watch(opened, (vacancy) => (vacancyChat.state.value.open = vacancy), { immediate: true });
onBeforeUnmount(() => (vacancyChat.state.value.open = null));

onMounted(() => {
  load();
  if (vault.state.value.status !== 'ready' || !vault.state.value.items.length) vault.load();
});
</script>

<template>
  <div data-page-tour="vacancies" :data-page-tour-ready="!isLoading && !isOpening" class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView screen="vacancies">
      <template #empty>
  <div class="flex min-h-0 flex-1 flex-col overflow-y-auto bg-surface pb-[max(10rem,var(--ayla-float-height,10rem))]">
    <header class="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-7.5 sm:px-13.25">
      <div class="justify-self-start"><LayoutMenuLogo /></div>
      <div class="flex items-center justify-center gap-2">
        <AylaSlashIcon class="h-7.5 w-4.5" />
        <h1 class="text-3xl font-semibold text-brand max-sm:text-2xl">{{ VACANCIES_TITLE }}</h1>
      </div>
    </header>

    <div class="mx-auto flex w-full max-w-270 flex-1 flex-col gap-4 px-4 pb-10 pt-8 sm:px-6">
      <p v-if="saved.state.value.problem" role="alert" class="rounded-xl bg-status-rejected-surface p-3 text-sm text-status-rejected">
        {{ saved.state.value.problem }}
      </p>

      <VacancySkillCompass
        v-if="showsCompass"
        :compass="compass"
        :vacancies="everyVacancy"
        @back="showCompass(false)"
        @ask="(skill, vacancy) => vacancyChat.ask(vacancyGapAsk(skill, vacancy), null, chatOf(vacancy))"
      />

      <VacancyDetail
        v-else-if="opened"
        :key="opened.id"
        :vacancy="opened"
        :tint="listRef?.tintOf(opened)"
        :back-label="COMPASS_BACK"
        @back="open(null)"
        @ask="vacancyChat.ask(vacancyAsk(opened), null, chatOf(opened))"
        @ask-gap="vacancyChat.ask(vacancyGapAsk($event, opened), null, chatOf(opened))"
        @task="runTask($event, opened)"
      />

      <p v-else-if="isOpening" role="status" class="py-10 text-center text-sm text-subtle">{{ VACANCIES_LOADING }}</p>

      <div v-else-if="openId" class="flex flex-col items-center gap-3 py-16 text-center">
        <p class="text-sm text-subtle">{{ VACANCY_GONE }}</p>
        <button type="button" class="min-h-10 rounded-field px-3 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="open(null)">
          {{ COMPASS_BACK }}
        </button>
      </div>

      <!-- Kept while a vacancy is open, so its colour and the filter are still there on the way back. -->
      <div v-show="!showsCompass && !openId" class="flex flex-col gap-4">
        <p class="text-sm font-medium text-subtle">{{ VACANCIES_PAGE_HINT }}</p>
        <VacancySkillCompassCard v-if="compass.vacancyCount > 0" :compass="compass" @open="showCompass(true)" />
        <VacancyTabs data-page-onboarding="vacancies-tabs" v-model="tab" :found="foundVacancies.length" :saved="saved.state.value.saved.length" :applications="applications.state.value.drafts.length" />

        <div id="vacancy-tab-panel" data-page-onboarding="vacancies-results" role="tabpanel" :aria-labelledby="`vacancy-tab-${tab}`" class="flex flex-col gap-4">
          <ApplyApplicationsList v-if="tab === 'applications'" />

          <p v-else-if="isLoading" role="status" class="py-10 text-center text-sm text-subtle">{{ VACANCIES_LOADING }}</p>

          <div v-else-if="status === 'failed'" class="flex flex-col items-center gap-3 py-16 text-center">
            <p class="text-sm text-subtle">{{ tab === 'saved' ? VACANCY_SAVED_LOAD_FAILED : VACANCY_FOUND_LOAD_FAILED }}</p>
            <button type="button" class="min-h-10 rounded-field px-3 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand" @click="load">
              {{ VACANCY_RETRY }}
            </button>
          </div>

          <div v-else-if="!tabVacancies.length" class="flex flex-col items-center gap-5 py-10">
            <VacancyEmptyState
              icon="IconBriefcase"
              icon-class="size-6"
              :title="tab === 'saved' ? VACANCY_SAVED_EMPTY_TITLE : VACANCY_FOUND_EMPTY_TITLE"
              :message="tab === 'saved' ? VACANCY_SAVED_EMPTY : VACANCY_FOUND_EMPTY_ON_PAGE"
            />
            <button
              v-if="tab === 'found'"
              data-page-onboarding="vacancies-search"
              type="button"
              class="flex min-h-11 items-center gap-2 rounded-pill bg-brand px-5 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              @click="vacancyChat.ask(VACANCY_SEARCH_ASK)"
            >
              <LayoutAylaGlyph class="h-3.5 w-3" />
              {{ VACANCY_SEARCH_WITH_AYLA }}
            </button>
          </div>

          <template v-else>
            <VacancySearchSummary v-if="tab === 'found'" :search="found.state.value.search" :used-data="found.state.value.usedData" />
            <VacancyList
              ref="list"
              :key="tab"
              :vacancies="tabVacancies"
              @open="open($event.id)"
              @ask="vacancyChat.ask(vacancyAsk($event), null, chatOf($event))"
            />
          </template>
        </div>
      </div>

      <p class="sr-only" aria-live="polite">{{ saved.state.value.announcement }}</p>
    </div>
  </div>
      </template>
    </AylaChatView>
  </div>
</template>
