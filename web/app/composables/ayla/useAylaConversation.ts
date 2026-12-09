import type { AylaActionResult, AylaAppAction, AylaAppState, AylaAttachment, AylaErrorCode, AylaInput, AylaRequest, AylaRequestContext, ChatMessage, AylaReply, AylaScreen } from '~/types/ayla';

export type ConversationLoadStatus = 'idle' | 'loading' | 'ready' | 'notFound' | 'failed';

interface ConversationState {
  conversationId: string | null;
  messages: ChatMessage[];
  loadStatus: ConversationLoadStatus;
  isWriting: boolean;
  error: AylaErrorCode | null;
  announcement: string;
  // The rounds Ayla took of her own after her actions, since the user's last question.
  followUpRounds: number;
  // One line about what Ayla is doing while she thinks ("Ayla zoekt vacatures: …"); null is plain thinking.
  activity: string | null;
}

/** The actions of an answer that just came in, for the chat screen to carry out once. */
export interface AylaActionRequest {
  id: string;
  actions: AylaAppAction[];
  // She wants to hear what came of them, to go on.
  continues: boolean;
  // The page her answer opens, once the actions are done.
  screen: AylaScreen | null;
  // The piece of evidence her answer points to, and the question it answers: it may name the evidence instead.
  itemId: string | null;
  asked: string;
}

/** The vault item a new chat is about ("Vraag Ayla over dit bewijs"): every question then goes with it. */
export interface AylaItemContext {
  itemId: string;
  title: string;
  // Several items chosen with the plus button: the chat is about all of them ("3 items uit je kluis").
  itemIds?: string[];
}

export interface SendOptions {
  text: string;
  attachments?: AylaAttachment[];
  // Files sent earlier in this chat that go along again, so Ayla still sees them; they are not shown under the message.
  carriedAttachments?: AylaAttachment[];
  // The same, read only after the question is on screen, so answering never waits for the files.
  getCarriedAttachments?: () => Promise<AylaAttachment[]>;
  input?: AylaInput;
  // What the user has open, such as the vault, so Ayla knows where the question comes from.
  context?: AylaRequestContext;
  // Starts a new chat inside this project; ignored when the chat already exists.
  projectId?: string;
  // Starts a new chat inside this plan, for this step of it; ignored when the chat already exists.
  planId?: string;
  planStepId?: string;
  // How the app is set right now, so Ayla skips what is already so.
  app?: AylaAppState;
  onConversationStarted?: (conversationId: string) => void;
}

/** What to put back in the composer when a question could not be sent. */
export interface SendResult {
  failedText: string | null;
  failedAttachments: AylaAttachment[];
}

// Lives outside the state: an AbortController cannot be serialised, and sending only happens in the browser.
let stopController: AbortController | null = null;

function createEmptyState(): ConversationState {
  return {
    conversationId: null,
    messages: [],
    loadStatus: 'idle',
    isWriting: false,
    error: null,
    announcement: '',
    followUpRounds: 0,
    activity: null,
  };
}

/**
 * The open conversation, shared between the home screen and the chat screen, so a question asked on the home
 * screen keeps streaming while the app moves to /ayla/<id>.
 */
export function useAylaConversation() {
  const router = useRouter();
  const state = useState<ConversationState>('ayla-conversation', createEmptyState);
  // A question taken back with "Aanpassen", waiting for the composer to pick it up.
  const questionToEdit = useState<string | null>('ayla-question-to-edit', () => null);
  // A starter chosen during onboarding, picked up when the home chat has mounted.
  const questionForNewChat = useState<string | null>('ayla-question-for-new-chat', () => null);
  const redoError = useState<string | null>('ayla-redo-error', () => null);
  const itemContext = useState<AylaItemContext | null>('ayla-item-context', () => null);
  // Counts up for every new chat, so the chatbox on the screen takes the cursor ("Nieuwe chat" visibly does something).
  const newChatCount = useState('ayla-new-chat-count', () => 0);
  // Set just before the new chat opens, which then takes it over; any other new chat starts without one.
  const nextItemContext = useState<AylaItemContext | null>('ayla-next-item-context', () => null);
  // Only an answer that just came in asks for its actions: opening an older chat never carries them out again.
  const actionRequest = useState<AylaActionRequest | null>('ayla-action-request', () => null);
  const { streamQuestion, loadMessages, removeLastTurn } = useAyla();
  const plans = usePlans();
  const chats = useAylaChats();
  const vacancyChat = useVacancyChat();
  const vault = useVault();

  function stop() {
    stopController?.abort();
  }

  function startNew() {
    stop();
    actionRequest.value = null;
    vacancyChat.endPractice();
    state.value = { ...createEmptyState(), loadStatus: 'ready' };
    itemContext.value = nextItemContext.value;
    nextItemContext.value = null;
  }

  /** "Nieuwe chat" was clicked: the chatbox on the screen takes the cursor. */
  function focusComposer() {
    newChatCount.value += 1;
  }

  /** Starts a new chat about one vault item. */
  function askAboutItem(context: AylaItemContext) {
    nextItemContext.value = context;
    return navigateTo('/');
  }

  /** Items from the vault chosen with the plus button: the conversation is about them from here on. */
  function attachItems(items: { id: string; title: string }[], isAnswerToAyla = false) {
    const [first] = items;
    if (!first) return;
    // Chosen with "Kies zelf": also one item goes as a list, so Ayla goes on with what she asked it for.
    itemContext.value =
      items.length === 1
        ? { itemId: first.id, title: first.title, ...(isAnswerToAyla ? { itemIds: [first.id] } : {}) }
        : { itemId: first.id, title: AYLA_CONTEXT_ITEMS(items.length), itemIds: items.map((item) => item.id) };
  }

  function clearItemContext() {
    itemContext.value = null;
  }

  function getChatContext(options: SendOptions): AylaRequestContext | undefined {
    if (itemContext.value?.itemIds?.length) return { screen: 'vault', itemIds: itemContext.value.itemIds };
    if (itemContext.value) return { screen: 'vaultItem', itemId: itemContext.value.itemId };
    return options.context;
  }

  /** A button on a vacancy, a practice interview or the vacancy that is open goes along too (iOS requestContext). */
  function getRequestContext(options: SendOptions) {
    return vacancyChat.contextFor(options.text, getChatContext(options));
  }

  async function open(conversationId: string) {
    const isAlreadyOpen = state.value.conversationId === conversationId && state.value.loadStatus === 'ready';
    if (isAlreadyOpen) return;

    stop();
    actionRequest.value = null;
    vacancyChat.endPractice();
    // The item belongs to the chat it was asked in, not to another chat opened from the list.
    clearItemContext();
    state.value = { ...createEmptyState(), conversationId, loadStatus: 'loading' };
    const { data, isNotFound } = await loadMessages(conversationId);
    if (state.value.conversationId !== conversationId) return;

    if (isNotFound) state.value.loadStatus = 'notFound';
    else if (!data) state.value.loadStatus = 'failed';
    else {
      state.value.messages = data;
      state.value.loadStatus = 'ready';
    }
  }

  function removeMessages(ids: string[]) {
    state.value.messages = state.value.messages.filter((message) => !ids.includes(message.id));
  }

  function addTurn(text: string, attachments: AylaAttachment[]) {
    const question = createMessage('user', text);
    question.attachmentNames = attachments.map((attachment) => attachment.name);
    const answer = { ...createMessage('ayla', ''), isWriting: true };
    state.value.messages.push(question, answer);

    // Read the answer back from the state, so changes to it are reactive.
    const reactiveAnswer = state.value.messages[state.value.messages.length - 1] as ChatMessage;
    return { questionId: question.id, answer: reactiveAnswer };
  }

  /** Sends one turn and shows the answer while Ayla writes. `asked` is the user's own question, empty for a round of hers. */
  async function streamAnswer(request: AylaRequest, answer: ChatMessage, asked: string, onConversationStarted?: (conversationId: string) => void) {
    state.value.error = null;
    state.value.isWriting = true;
    stopController = new AbortController();
    const result = await streamQuestion(
      request,
      {
        onStart(conversationId) {
          if (state.value.conversationId) return;
          state.value.conversationId = conversationId;
          state.value.loadStatus = 'ready';
          onConversationStarted?.(conversationId);
        },
        onText(writtenText) {
          answer.text = writtenText;
        },
        onStatus(status) {
          state.value.activity = vacancyActivity(status);
          // What she finds shows as cards in the chat: asked on a page such as the vault, the chat opens.
          showChat();
        },
        onReply(reply) {
          answer.text = reply.text;
          answer.reply = reply;
          answer.isWriting = false;
          state.value.announcement = `${AYLA_NAME}: ${reply.text}`;
          const actions = actionsToRun(reply);
          if (getVacancyBlocks(reply).length || getEducations(reply).length) showChat();
          // Her actions come first: the page her answer opens waits until they are done.
          if (actions.length) {
            actionRequest.value = { id: reply.id, actions, continues: reply.continues === true, screen: reply.navigation?.screen ?? null, itemId: reply.navigation?.itemId ?? null, asked };
          } else {
            void openRequestedScreen(reply, asked);
          }
          // Only an answer that just came in: opening an older chat never applies its plan changes again.
          plans.followReply(reply, state.value.conversationId ?? reply.conversationId, asked);
        },
      },
      stopController.signal,
    );
    state.value.isWriting = false;
    state.value.activity = null;
    stopController = null;
    answer.isWriting = false;
    // The chat list follows at once (a new chat, its title, its place at the top), also when no change comes in live.
    if (!result.error && state.value.conversationId) chats.load();
    return result;
  }

  async function send(options: SendOptions): Promise<SendResult> {
    const text = options.text.trim();
    const attachments = options.attachments ?? [];
    const nothingFailed = { failedText: null, failedAttachments: [] };
    if (!text || state.value.isWriting) return nothingFailed;

    state.value.error = null;
    state.value.activity = null;
    state.value.isWriting = true;
    state.value.followUpRounds = 0;
    actionRequest.value = null;
    const { questionId, answer } = addTurn(text, attachments);
    const context = getRequestContext(options);
    // Read only now, after the question is already on screen, so a click never waits for the files.
    const carried = options.carriedAttachments ?? (await options.getCarriedAttachments?.()) ?? [];

    const result = await streamAnswer(
      {
        text,
        device: 'web',
        input: options.input ?? 'text',
        ...(state.value.conversationId
          ? { conversationId: state.value.conversationId }
          : {
              ...(options.projectId ? { projectId: options.projectId } : {}),
              ...(options.planId ? { planId: options.planId, ...(options.planStepId ? { planStepId: options.planStepId } : {}) } : {}),
            }),
        ...(attachments.length || carried.length
          ? { attachments: [...attachments, ...carried] }
          : {}),
        ...(context ? { context } : {}),
        ...(options.app ? { app: options.app } : {}),
      },
      answer,
      text,
      options.onConversationStarted,
    );

    // Stopped after Ayla wrote something: the server keeps it as her answer, so it stays on screen.
    const keepsAnswer = result.isStopped && answer.text.length > 0;
    if (!result.error && (keepsAnswer || !result.isStopped)) return nothingFailed;

    // Nothing was saved on the server: take the turn away and give the question back.
    removeMessages([questionId, answer.id]);
    if (result.error === 'conversation_not_found') state.value.loadStatus = 'notFound';
    state.value.error = result.error;
    return { failedText: text, failedAttachments: attachments };
  }

  /** Something the app says itself in Ayla's place: what she did after a Ja, or what she could not do. */
  function say(text: string) {
    state.value.messages.push({ ...createMessage('ayla', text), isLocal: true });
    state.value.announcement = `${AYLA_NAME}: ${text}`;
  }

  /** The user said Ja to what waits for it: the answer and what she then did show in the chat. */
  function confirmActions(yes: string, done: string) {
    state.value.messages.push({ ...createMessage('user', yes), isLocal: true });
    say(done);
  }

  function takeActionRequest() {
    const request = actionRequest.value;
    actionRequest.value = null;
    return request;
  }

  /**
   * What came of her actions goes back to her and she takes a round of her own (iOS continueAfter): another way when
   * something failed, or the rest of a job that did not fit in one answer. `otherwise` is what the app says itself
   * when she cannot be reached, so a step that failed is never left unsaid.
   */
  async function continueAfter(results: AylaActionResult[], otherwise: string | null, app?: AylaAppState, attachments: AylaAttachment[] = []) {
    const conversationId = state.value.conversationId;
    const canContinue = conversationId && results.length && !state.value.isWriting && state.value.followUpRounds < AYLA_MAX_FOLLOW_UP_ROUNDS;
    if (!canContinue) {
      if (otherwise) say(otherwise);
      return;
    }
    state.value.followUpRounds += 1;
    state.value.messages.push({ ...createMessage('ayla', ''), isWriting: true });
    const answer = state.value.messages[state.value.messages.length - 1] as ChatMessage;
    const context = getRequestContext({ text: '' });
    const result = await streamAnswer(
      {
        text: AYLA_FOLLOW_UP_TEXT, device: 'web', input: 'text', conversationId, results,
        ...(attachments.length ? { attachments } : {}), ...(context ? { context } : {}), ...(app ? { app } : {}),
      },
      answer,
      '',
    );
    if (!result.error && answer.text) return;
    removeMessages([answer.id]);
    say(otherwise ?? AYLA_ACTION_COULD_NOT_CONTINUE);
  }

  /** Her search results are cards in the chat itself: from a page such as the vault, the chat opens. */
  function showChat() {
    const chat = state.value.conversationId;
    if (!chat || isOnAylaScreen(router.currentRoute.value.path)) return;
    navigateTo(`/ayla/${encodeURIComponent(chat)}`);
  }

  /**
   * The one piece of evidence her answer opens: the one she points to, or the one the question names when she only
   * points to the vault (she sees no titles until you let her look).
   */
  async function itemToOpen(navigation: { screen: AylaScreen | null; itemId?: string | null } | null | undefined, asked: string): Promise<string | null> {
    const screen = navigation?.screen ?? null;
    if (screen === 'vaultItem' && navigation?.itemId) return navigation.itemId;
    // Also when she points nowhere: a short "open leidinggevende plus" names the evidence itself.
    const mayName = !screen || screen === 'vault' || screen === 'vaultItem';
    if (!mayName || !asksToOpen(asked) || screenAskedFor(asked) || pathAskedFor(asked)) return null;
    if (vault.state.value.status !== 'ready') await vault.load();
    return itemAskedFor(asked, vault.state.value.items)?.id ?? null;
  }

  /** The user asked Ayla to open a part of PAVE ("ga naar mijn kluis"): opening changes nothing, so no confirmation. */
  async function openRequestedScreen(reply: AylaReply, asked: string) {
    const itemId = offersToAddEvidence(reply) ? null : await itemToOpen(reply.navigation, asked);
    if (itemId) {
      const chat = state.value.conversationId;
      setTimeout(() => state.value.conversationId === chat && navigateTo(evidencePage(itemId, chat)), 800);
      return;
    }
    // The model does not always fill in `navigation`; a plain "open mijn kluis" is understood from the question itself.
    const screen = reply.navigation?.screen ?? screenAskedFor(asked);
    if (offersToAddEvidence(reply)) return;
    // Meldingen is no screen of the contract; a plain "open mijn meldingen" opens it all the same.
    const path = screen ? null : pathAskedFor(asked);
    if (path && hasPageAt(router.getRoutes(), path) && router.currentRoute.value.path !== path) {
      const chatNow = state.value.conversationId;
      setTimeout(() => navigateTo(placeWithChat(path, { path, query: {} }, chatNow)), 800);
    }
    if (!screen) return;
    // Vacancies Ayla just found are already in the middle of this chat.
    if (screen === 'vacancies' && latestVacancySearch(reply)) return;
    const route = getScreenRoute(screen);
    if (!route || !hasPageAt(router.getRoutes(), route.path)) return;
    if (router.currentRoute.value.path === route.path) return;
    // A short pause so the answer ("Ik open je kluis") can be read first.
    // Every page Ayla's chat sits on keeps it open next to it (?chat=<id>), so the conversation carries on there.
    const chat = state.value.conversationId;
    const to = route.path === '/' ? route.path : placeWithChat(route.path, { path: route.path, query: {} }, chat);
    setTimeout(() => navigateTo(to), 800);
  }

  /** "Nieuw antwoord" (asks the last question again) or "Aanpassen" (puts it back in the composer). */
  async function changeLastTurn(mode: 'answerAgain' | 'editQuestion') {
    const conversationId = state.value.conversationId;
    redoError.value = null;
    if (!conversationId || state.value.isWriting) return;

    const { question } = await removeLastTurn(conversationId);
    if (question === null) {
      redoError.value = AYLA_REDO_FAILED;
      return;
    }
    // What the app said itself is not in the stored chat: it goes with the turn it followed.
    state.value.messages = state.value.messages.filter((message) => !message.isLocal).slice(0, -2);
    if (mode === 'editQuestion') questionToEdit.value = question;
    else await send({ text: question });
  }

  return {
    state,
    questionToEdit,
    questionForNewChat,
    redoError,
    itemContext,
    newChatCount,
    focusComposer,
    open,
    startNew,
    askAboutItem,
    attachItems,
    clearItemContext,
    send,
    stop,
    changeLastTurn,
    actionRequest,
    takeActionRequest,
    itemToOpen,
    say,
    confirmActions,
    continueAfter,
  };
}
