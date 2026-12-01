import type { AylaRequestContext, Vacancy, VacancyTask } from '~/types/ayla';

interface PendingQuestion {
  id: number;
  text: string;
}

interface VacancyChatState {
  // A question for Ayla from a vacancy, waiting for the chat to be on screen (iOS AylaChatModel.vacancyRequest).
  pending: PendingQuestion | null;
  // A button on a vacancy: the next question goes along with this, once.
  nextContext: AylaRequestContext | null;
  // A practice interview for this vacancy is going on: every question goes along with it until it stops.
  practice: Vacancy | null;
  // The vacancy that is open in the chat, so "past deze bij mij?" is about that one.
  open: Vacancy | null;
  // Picked to compare, at most three.
  compareIds: string[];
  // A button under the chat waits for a vacancy: the next card you click gets a plan or opens the CV maker.
  picking: VacancyPick | null;
}

export type VacancyPick = 'plan' | 'apply';

const CHAT_PATHS = /^\/($|ayla\/(?!geheugen))/;

/**
 * What a vacancy asks of the chat: Ayla's help with it (the buttons), a practice interview, and which vacancy is open.
 * The chat itself sends the question (AylaChatView), with the context this composable hands to useAylaConversation.
 */
export function useVacancyChat() {
  const route = useRoute();
  const state = useState<VacancyChatState>('pave-vacancy-chat', () => ({
    pending: null,
    nextContext: null,
    practice: null,
    open: null,
    compareIds: [],
    picking: null,
  }));

  /** Sends a question in the chat: here when a chat is on screen, else in `conversationId` or in a new chat. */
  async function ask(text: string, context: AylaRequestContext | null = null, conversationId: string | null = null) {
    state.value.nextContext = context;
    state.value.pending = { id: Date.now(), text };
    if (CHAT_PATHS.test(route.path)) return;
    await navigateTo(conversationId ? `/ayla/${conversationId}` : '/');
  }

  /** The chat is on screen and takes the question that was waiting. */
  function takePending() {
    const text = state.value.pending?.text ?? null;
    state.value.pending = null;
    return text;
  }

  function runTask(task: Exclude<VacancyTask, 'prepare'>, vacancies: Vacancy[], conversationId: string | null = null) {
    const request = vacancyTaskRequest(task, vacancies);
    if (!request) return;
    if (task === 'compare') state.value.compareIds = [];
    if (task === 'interview') state.value.practice = vacancies[0] ?? null;
    return ask(request.text, request.context, conversationId);
  }

  function stopPractice() {
    if (state.value.practice) ask(VACANCY_PRACTICE_STOP_QUESTION);
  }

  /**
   * Another conversation opens: a practice that was going on ends at once. Not when the chat opens for a question
   * that is still waiting; that question, and the practice it starts, belong to the chat that opens.
   */
  function endPractice() {
    if (state.value.pending) return;
    state.value.practice = null;
    state.value.nextContext = null;
  }

  function toggleCompare(vacancy: Vacancy) {
    const ids = state.value.compareIds;
    if (ids.includes(vacancy.id)) state.value.compareIds = ids.filter((id) => id !== vacancy.id);
    else if (ids.length < VACANCY_COMPARE_MAX) state.value.compareIds = [...ids, vacancy.id];
  }

  /**
   * What goes along with this question (iOS requestContext): a task from a button, the practice interview, or the
   * vacancy that is open. `base` is what the chat would send otherwise, such as items chosen from the vault.
   */
  function contextFor(text: string, base: AylaRequestContext | undefined): AylaRequestContext | undefined {
    const chosen = base?.itemIds?.length ? { itemIds: base.itemIds } : {};
    const task = state.value.nextContext;
    if (task) {
      state.value.nextContext = null;
      return { ...task, ...chosen };
    }
    const practice = state.value.practice;
    if (practice) {
      // The question that ends the practice is still sent as part of it, so Ayla sums it up.
      if (vacancyEndsPractice(text)) state.value.practice = null;
      return { screen: 'vacancies', ...chosen, vacancy: toOpenVacancy(practice), task: 'interview' };
    }
    const open = state.value.open;
    if (!open || base?.itemId) return base;
    if (base?.itemIds?.length) return { ...base, vacancy: toOpenVacancy(open) };
    if (base && base.screen !== 'vacancies') return base;
    return { screen: 'vacancies', vacancy: toOpenVacancy(open) };
  }

  return { state, ask, takePending, runTask, stopPractice, endPractice, toggleCompare, contextFor };
}
