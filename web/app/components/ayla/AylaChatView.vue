<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import AylaOnboardingPrompt from './shared/AylaOnboardingPrompt.vue';
import type { AylaAttachment, AylaErrorCode, AylaScreen, AylaVaultItemProposal } from '~/types/ayla';
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';
import type { VaultItem } from '~/types/vault';
import type { AylaActionRequest } from '~/composables/ayla/useAylaConversation';

const props = defineProps<{
  // The screen this chat sits on, such as the vault: the chatbox then says so and Ayla hears it with the question.
  screen?: AylaScreen;
  // A new chat started here belongs to this project.
  projectId?: string;
  // The start page of Vergrendelde chats: a new chat started here is locked.
  isLocked?: boolean;
  // The start page of a project or of Vergrendelde chats: the chatbox sits at the top, the chat list under it.
  hasComposerOnTop?: boolean;
  placeholder?: string;
  // What is open on a page without a screen of its own, such as Meldingen: Ayla hears it with the question, and the
  // chatbox floats over the page with this pill, as on the vault. A question asked there goes on in the chat itself.
  seeing?: string;
  pill?: { label: string; icon: PaveAssetIconName };
}>();

interface ErrorAction {
  label: string;
  to: string;
}

const ERROR_ACTIONS: Partial<Record<AylaErrorCode, ErrorAction>> = {
  not_signed_in: { label: AYLA_SIGN_IN_AGAIN_ACTION, to: '/login' },
  insufficient_aal: { label: AYLA_ENTER_CODE_ACTION, to: MFA_VERIFY_PATH },
  conversation_not_found: { label: AYLA_NEW_CHAT, to: '/' },
};

const conversation = useAylaConversation();
const onboarding = useAylaOnboarding();
// What Ayla does in the app herself: carried out here, one step after the other, with a line per step.
const aylaActions = useAylaActions();
const voice = useAylaVoice();
const memory = useAylaMemory();
const vaultAdd = useVaultAdd();
const vault = useVault();
const projects = useAylaProjects();
const router = useRouter();
// A chat started with "Nieuwe chat" on a project belongs to it; the chip above the chatbox says so, ✕ undoes it.
const newChatProject = computed(() =>
  conversationId.value ? null : (projects.find(projects.state.value.newChatProjectId ?? '') ?? null),
);
// "Nieuwe vergrendelde chat": the chip says so, and the chat is locked as soon as it exists.
const lock = useAylaChatLock();
const isNewChatLocked = computed(() => !conversationId.value && (props.isLocked || lock.state.value.isNewChatLocked));
const chatProjectId = computed(() => props.projectId ?? newChatProject.value?.id);
// "Bespreken met Ayla" on a plan: the new chat belongs to that plan (and step); the chip says so, ✕ undoes it.
const plans = usePlans();
const newChatPlan = computed(() => (conversationId.value ? null : plans.find(plans.state.value.newChat?.planId)));
// "Plan toevoegen": the list of plans, the form of the Plan page for a new one, and Ayla's steps for a plan made "with
// Ayla", as on the Plan page.
const isPickingPlan = ref(false);
const isCreatingPlan = ref(false);
const proposalPlanId = ref<string | null>(null);
const isProposingSteps = ref(false);
const proposalPlan = computed(() => plans.find(proposalPlanId.value));
const { readDraft, saveDraft } = useAylaDraft();
// A question from a vacancy ("Wat mis ik?", "Vraag Ayla"), asked here or on Vacatures: sent once this chat is on screen.
const vacancyChat = useVacancyChat();
const chatVacancies = useChatVacancies();

const text = ref('');
const attachments = ref<AylaAttachment[]>([]);
const isComposerReading = ref(false);
const composerRef = useTemplateRef<{ openFilePicker: () => void; focus: () => void }>('composer');
const pickerRef = useTemplateRef<{ open: () => void }>('picker');
// The files sent in this chat, so "Zet in de kluis" takes the same files along (iOS keeps them for the chat).
// After a Ja Ayla saves it herself (iOS): busy while she does, then what she added.
const isSavingToVault = ref(false);
// The item Ayla just put in the vault, for her follow-up question (iOS followUp): a Ja to "Wil je er een foto bij doen?"
// picks photos for it, a Ja to "Wil je iemand vragen dit te bevestigen?" opens asking for it.
// Per chat (by id; a new chat under ''), so it survives the move from the home screen to /ayla/<id>.
const addedByChat = useState<Record<string, { itemId: string; title: string; files?: string[] }>>('ayla-last-added', () => ({}));
const lastAdded = computed({
  get: () => addedByChat.value[conversationId.value ?? ''] ?? null,
  set: (added: { itemId: string; title: string; files?: string[] } | null) => {
    const key = conversationId.value ?? '';
    const next = { ...addedByChat.value };
    if (added) next[key] = added;
    else delete next[key];
    addedByChat.value = next;
  },
});
const confirmItemId = ref<string | null>(null);
const followUpPhotosRef = useTemplateRef<HTMLInputElement>('followUpPhotos');
const followUpProblem = ref<string | null>(null);
// After a save from the chat without a logo or cover: the chat asks for them, as the form would show them.
const missingLook = ref<{ logo: boolean; cover: boolean } | null>(null);
const lookPickerRef = useTemplateRef<HTMLInputElement>('lookPicker');
const lookRole = ref<'logo' | 'cover'>('logo');

// How tall the chatbox with Ayla's answer is where it floats over a screen: the screen keeps that much room at the
// bottom, so its last row can be scrolled above it.
const floatingRef = useTemplateRef<HTMLDivElement>('floating');
const floatHeight = ref(0);
let floatObserver: ResizeObserver | null = null;
onMounted(() => {
  if (!floatingRef.value || typeof ResizeObserver === 'undefined') return;
  floatObserver = new ResizeObserver(([entry]) => (floatHeight.value = Math.ceil(entry?.borderBoxSize?.[0]?.blockSize ?? entry?.contentRect.height ?? 0)));
  floatObserver.observe(floatingRef.value);
});
onBeforeUnmount(() => floatObserver?.disconnect());

const state = computed(() => conversation.state.value);
const itemContext = computed(() => conversation.itemContext.value);
const conversationId = computed(() => state.value.conversationId);
const hasMessages = computed(() => state.value.messages.length > 0);
const showsOnboardingPrompt = computed(() =>
  (onboarding.canInvite.value || onboarding.isInvited.value) && !hasMessages.value
  && state.value.loadStatus === 'ready' && !state.value.isWriting
  && !isReadingFiles.value && !voice.isActive.value,
);
const latestAnswer = computed(() => {
  const last = state.value.messages.at(-1);
  return last?.role === 'ayla' ? last : null;
});
// Like iOS (phase .thinking): the small blocks with "Ayla denkt na…" only until Ayla's first words arrive.
const isThinking = computed(() => state.value.isWriting && !latestAnswer.value?.text);
// Ayla is reading what the user attached: the one wait that gets the big "Gegevens ophalen" loader.
const isReadingAttachment = computed(() => {
  const question = state.value.messages.at(-2);
  return isThinking.value && question?.role === 'user' && question.attachmentNames.length > 0;
});
const isReadingFiles = computed(() => isComposerReading.value || isReadingAttachment.value);
// The vault shows under the chatbox until a chat starts.
const isFloating = computed(() => Boolean(props.screen || props.seeing));
// The pill in the chatbox on a page Ayla's chat sits on: which page this is, so you know she knows.
const SCREEN_PILLS: Partial<Record<AylaScreen, { label: string; icon: PaveAssetIconName }>> = {
  vault: { label: AYLA_VAULT_LABEL, icon: 'IconFolderSolid' },
  plans: { label: PLAN_TITLE, icon: 'IconMapSolid' },
  profile: { label: SHARE_PAGE_TITLE, icon: 'IconUserSolid' },
  vacancies: { label: VACANCIES_TITLE, icon: 'IconBriefcaseSolid' },
  settings: { label: SETTINGS_TITLE, icon: 'IconSettings' },
};
const screenPill = computed(() => props.pill ?? (props.screen ? SCREEN_PILLS[props.screen] ?? null : null));
// What is open on this page, in a few words for Ayla (iOS seeingNow): the page, and that a folder, a piece of
// evidence or a plan is open. Names from the vault stay here; a plan's name she already knows.
const { onScreen } = useAylaOnScreen();
const seeingNow = computed(() => {
  if (props.seeing) return props.seeing;
  if (props.screen === 'vault') {
    if (onScreen.value.itemId) return 'de kluis, met één bewijsstuk open';
    if (onScreen.value.folderId) return 'de kluis, in een map';
    return 'de kluis';
  }
  if (props.screen === 'plans') {
    const plan = plans.find(onScreen.value.planId);
    return plan ? `het plan "${plan.name.replace(/"/g, "'")}", helemaal open` : 'de lijst met plannen';
  }
  return null;
});
// One piece of evidence open in the vault goes along as itself: Ayla sees it when she may, and "dit" is about it.
const screenContext = computed(() => {
  if (!props.screen) return null;
  return props.screen === 'vault' && onScreen.value.itemId ? { screen: 'vaultItem' as const, itemId: onScreen.value.itemId } : { screen: props.screen };
});
const errorMessage = computed(() => (state.value.error ? getAylaErrorMessage(state.value.error) : null));
const errorAction = computed(() => (state.value.error ? ERROR_ACTIONS[state.value.error] : undefined));
// The user's question that Ayla's newest answer is about.
const askedText = computed(() => {
  const question = state.value.messages.at(-2);
  return latestAnswer.value && question?.role === 'user' ? question.text : '';
});
// Ayla's answer to "Toegevoegd aan mijn kluis: …" or "Ik heb … foto's toegevoegd aan …": her follow-up about that item.
// Asking someone to confirm it may also come one answer later, after a Nee to the photo: that is still about this item.
const isFollowUp = computed(
  () =>
    Boolean(lastAdded.value) &&
    (isAppVaultMessage(askedText.value) || /bevestig/i.test(lastQuestionSentence(latestAnswer.value?.text ?? '') ?? '')),
);
// What Ayla's newest answer does once the user says Ja (deleting, signing out, giving herself the use of evidence).
const waitingActions = computed(() => (state.value.isWriting ? [] : actionsWaitingForYes(latestAnswer.value?.reply)));
const actionSteps = computed(() => aylaActions.stepsFor(conversationId.value));
// "Kies zelf" on her question about the vault: the picker opens, and what is chosen is all she uses in this chat.
const picksForAyla = ref(false);
const canChooseItems = computed(
  () => Boolean(latestAnswer.value?.reply?.accessRequest) && Boolean(latestAnswer.value?.reply?.question?.choices.some((choice) => choice.id === AYLA_CHOOSE_CHOICE_ID)),
);
// Never an offer to add again right after something was added: Ja would save it twice.
const isVaultOffer = computed(
  () => !waitingActions.value.length && !isAppVaultMessage(askedText.value) && offersToAddEvidence(latestAnswer.value?.reply, askedText.value),
);
const openQuestion = computed(() => {
  if (isSavingToVault.value) return null;
  if (state.value.isWriting) {
    // Her words already end with a question for Ja or Nee: the buttons come now, not after the rest of her answer.
    // Not for putting something in the vault: that only comes once her whole answer is in, so nothing is saved while
    // she is still asking or finishing what she knows about it.
    const words = latestAnswer.value?.text ?? '';
    const last = lastQuestionSentence(words);
    const isAboutVault = /kluis/i.test(last ?? '');
    return last && !isAboutVault && words.trimEnd().endsWith('?') && endsWithYesNoQuestion(words)
      ? { text: last, choices: YES_NO }
      : null;
  }
  const question = getReplyQuestion(latestAnswer.value?.reply, askedText.value);
  return question && question.choices.length >= 2 ? question : null;
});
/**
 * What the tray under the chat asks, one thing at a time: after a save without a logo or cover, that first; Ayla's offer
 * to add something as "Ayla vult het in", "Zelf invullen" or "Nee"; otherwise her own question.
 */
const trayQuestion = computed(() => {
  if (missingLook.value && lastAdded.value && !isSavingToVault.value) {
    return {
      text: AYLA_LOOK_MISSING(missingLook.value.logo, missingLook.value.cover),
      caption: `${AYLA_ADDED_CAPTION(lastAdded.value.title)} ${AYLA_LOOK_MISSING(missingLook.value.logo, missingLook.value.cover)}`,
      choices: [
        ...(missingLook.value.logo ? [{ id: 'logo', label: AYLA_LOOK_LOGO }] : []),
        ...(missingLook.value.cover ? [{ id: 'cover', label: AYLA_LOOK_COVER }] : []),
        { id: 'done', label: AYLA_LOOK_DONE },
      ],
    };
  }
  const question = openQuestion.value;
  if (!question) return null;
  const isYesNo = question.choices.some((choice) => isYesChoice(choice.label));
  if (isVaultOffer.value && isYesNo) {
    return {
      text: question.text,
      caption: undefined,
      choices: [
        { id: 'ayla', label: AYLA_FILL_BY_AYLA },
        { id: 'self', label: AYLA_FILL_MYSELF },
        { id: 'no', label: 'Nee' },
      ],
    };
  }
  return { ...question, caption: undefined };
});
const YES_NO = [
  { id: 'yes', label: 'Ja' },
  { id: 'no', label: 'Nee' },
];
// A choice made while Ayla was still finishing her answer, handled as soon as it is complete.
const pendingChoice = ref<string | null>(null);
watch(
  () => state.value.isWriting,
  (isWriting) => {
    if (isWriting || pendingChoice.value === null) return;
    const label = pendingChoice.value;
    pendingChoice.value = null;
    choose(label);
  },
);

function restoreFailed(failedText: string | null, failedAttachments: AylaAttachment[]) {
  if (failedText === null) return;
  text.value = failedText;
  attachments.value = failedAttachments;
}

/** What you type and send: a short yes to "Wil je dit aan je kluis toevoegen?" saves it, as Ja does (iOS isConfirmation). */
async function sendTyped(questionText: string, input: 'text' | 'voice' = 'text') {
  if (!attachments.value.length && waitingActions.value.length && isConfirmation(questionText)) {
    text.value = '';
    return confirmWaitingActions(questionText.trim());
  }
  if (!attachments.value.length && canChooseItems.value && wantsToChooseItems(questionText)) {
    text.value = '';
    return chooseItemsForAyla();
  }
  if (await runAppCommand(questionText)) return;
  const isYesToVault =
    !attachments.value.length && isVaultOffer.value && asksToPutInVault(latestAnswer.value?.reply) && isConfirmation(questionText);
  if (!isYesToVault) return send(questionText, input);
  text.value = '';
  addToVault(questionText.trim(), getSuggestedSkills(latestAnswer.value?.reply), latestAnswer.value?.reply?.proposedAction?.vaultItem);
}

/**
 * "Open leidinggevende plus", "zet het thema op blauw", "ga terug": your own instruction in so many words is carried
 * out at once, without a round of Ayla's brain (iOS runAppCommand). False when the words are for Ayla.
 */
async function runAppCommand(questionText: string) {
  const asked = questionText.trim();
  if (!asked || asked.length > 120 || attachments.value.length || state.value.isWriting || isSavingToVault.value) return false;
  // Names of folders and evidence are looked up in the vault; it is read when the chat opens, and waited for here
  // only when the words open something.
  if (vault.state.value.status !== 'ready' && /\b(open|opent|openen|toon|bekijk|bekijken|naar|zien)\b/i.test(asked)) await vault.load();
  const command = appCommandIn(asked, {
    folders: vault.state.value.folders.map((folder) => ({ id: folder.id, name: folder.name })),
    items: vault.state.value.items.map((item) => ({ id: item.id, name: item.title })),
    inSettings: props.screen === 'settings',
  });
  if (!command) return false;
  const chatId = conversationId.value;
  const here = router.currentRoute.value;
  // Nothing is open beside the chat: "terug" and "sluit" are words for Ayla.
  const closes = command.kind === 'action' && ['back', 'close'].includes(command.action.do);
  if (closes && isOnAylaScreen(here.path) && !here.query.vacature) return false;
  if (command.kind === 'chatVacancies' && (!chatId || !chatVacancies.vacancies.value.length)) return false;
  text.value = '';
  aylaActions.clearSteps();
  if (command.kind === 'item') {
    await navigateTo(evidencePage(command.itemId, chatId));
    return true;
  }
  if (command.kind === 'chatVacancies') {
    await navigateTo(`/ayla/${encodeURIComponent(chatId!)}`);
    return true;
  }
  const run = await aylaActions.run([command.action], chatId);
  if (!run) return true;
  if (run.said.length) conversation.say(run.said.join(' '));
  if (run.opens && conversationId.value === chatId) await navigateTo(run.opens);
  return true;
}

/** A choice or words that may be an instruction for the app: carried out at once, or else sent to Ayla. */
async function ask(questionText: string) {
  if (!(await runAppCommand(questionText))) send(questionText);
}

/** The page a plain "open mijn kluis" or "open mijn meldingen" asks for, when the web has it and it is not open yet. */
function pageAskedFor(questionText: string) {
  const askedScreen = screenAskedFor(questionText);
  const askedRoute = askedScreen ? getScreenRoute(askedScreen) : null;
  const path = askedRoute?.path ?? pathAskedFor(questionText);
  if (!path || !hasPageAt(router.getRoutes(), path) || router.currentRoute.value.path === path) return null;
  return path;
}

async function send(questionText: string, input: 'text' | 'voice' = 'text') {
  const sentAttachments = attachments.value;
  rememberFiles(sentAttachments);
  const startedWithoutConversation = !conversationId.value;
  // Decided when sending, so nothing that happens while Ayla answers can drop it.
  const shouldLock = isNewChatLocked.value;
  // Also decided now: once the chat exists it is no longer a new chat, so the plan it starts in is gone from view.
  const startsInPlan = newChatPlan.value;
  conversation.redoError.value = null;
  aylaActions.clearSteps();
  text.value = '';
  attachments.value = [];
  // Without new files, the ones sent earlier in this chat go along again, so Ayla keeps seeing the photo.
  const chatId = conversationId.value;
  // Asked to open a page ("open kluis"): it opens at once, with the chat beside it, and Ayla answers there.
  const askedPath = pageAskedFor(questionText);
  if (askedPath && chatId) navigateTo(askedPath === '/' ? askedPath : placeWithChat(askedPath, { path: askedPath, query: {} }, chatId));

  const { failedText, failedAttachments } = await conversation.send({
    text: questionText,
    attachments: sentAttachments,
    ...(sentAttachments.length ? { carriedAttachments: [] } : { getCarriedAttachments: () => chatAttachmentsOf(chatId) }),
    input,
    app: { ...aylaActions.appState(chatId), ...(seeingNow.value ? { seeing: seeingNow.value.slice(0, 200) } : {}) },
    ...(screenContext.value ? { context: screenContext.value } : {}),
    ...(chatProjectId.value ? { projectId: chatProjectId.value } : {}),
    ...(startsInPlan
      ? { planId: startsInPlan.id, ...(plans.state.value.newChat?.stepId ? { planStepId: plans.state.value.newChat.stepId } : {}) }
      : {}),
    onConversationStarted(newId) {
      if (startsInPlan) {
        plans.state.value.newChat = null;
        plans.load(true);
      }
      moveNewChatFiles(newId);
      if (startedWithoutConversation) saveDraft(null, '');
      if (chatProjectId.value) projects.setMembership(newId, chatProjectId.value);
      if (shouldLock) lockNewChat(newId);
      projects.state.value.newChatProjectId = null;
      lock.state.value.isNewChatLocked = false;
      // On a screen such as the vault the chat stays where it was opened; only the home screen moves to /ayla/<id>.
      // Asked to open a screen ("open kluis"): Ayla takes you straight there, without a stop on /ayla/<id> first.
      if (askedPath) {
        navigateTo(askedPath === '/' ? askedPath : placeWithChat(askedPath, { path: askedPath, query: {} }, newId));
        return;
      }
      if (!props.screen) navigateTo(`/ayla/${newId}`);
      else navigateTo({ query: { ...router.currentRoute.value.query, chat: newId } }, { replace: true });
    },
  });
  restoreFailed(failedText, failedAttachments);
}

/** A plan just made from the chat: the chat goes in it (a new chat starts in it), and "Stappen van Ayla" proposes steps. */
async function joinNewPlan(planId: string) {
  if (conversationId.value) await plans.addChatToPlan(planId, conversationId.value);
  else plans.state.value.newChat = { planId, stepId: null, prompt: null };
  if (plans.state.value.proposesStepsFor !== planId) return;
  plans.state.value.proposesStepsFor = null;
  proposalPlanId.value = planId;
  isProposingSteps.value = true;
}

async function lockNewChat(id: string) {
  const { isFailed } = await lock.lockChat(id);
  if (isFailed) projects.showNotice(AYLA_LOCK_FAILED, true);
}

// While talking the field stays the same; a typed question is answered out loud too.
function sendWhileTalking() {
  voice.sendTyped(text.value);
  text.value = '';
}

// "Ja" to Ayla's "Wil je iets toevoegen?" opens Kluis aanvullen; the answer still goes to Ayla, as in the design.
function choose(label: string) {
  if (state.value.isWriting) {
    pendingChoice.value = label;
    return;
  }
  const reply = latestAnswer.value?.reply;
  if (waitingActions.value.length && isYesChoice(label)) {
    confirmWaitingActions(label);
    return;
  }
  if (canChooseItems.value && label === reply?.question?.choices.find((choice) => choice.id === AYLA_CHOOSE_CHOICE_ID)?.label) {
    chooseItemsForAyla();
    return;
  }
  if (missingLook.value && lastAdded.value) {
    if (label === AYLA_LOOK_LOGO) pickLook('logo');
    else if (label === AYLA_LOOK_COVER) pickLook('cover');
    else finishLook();
    return;
  }
  if (isVaultOffer.value && label === AYLA_FILL_MYSELF) {
    fillMyself(reply?.proposedAction?.vaultItem);
    return;
  }
  if (isFollowUp.value && isYesChoice(label) && answerFollowUp(label)) return;
  if (isVaultOffer.value && (label === AYLA_FILL_BY_AYLA || isYesChoice(label))) {
    addToVault(label, getSuggestedSkills(reply), reply?.proposedAction?.vaultItem);
    return;
  }
  ask(label);
}

/** Ja to what waits for it: the answer and what she then did show in the chat, and she does it once. */
async function confirmWaitingActions(yes: string) {
  const waiting = waitingActions.value;
  const replyId = latestAnswer.value?.reply?.id ?? '';
  const chatId = conversationId.value;
  if (!waiting.length) return;
  // She only says it is done when it can be done: evidence that is not there, or a chat not in the list yet.
  const missing = await aylaActions.missingFor(waiting, chatId);
  conversation.confirmActions(yes, missing ?? aylaActionsDone(waiting));
  if (!missing) await runActions({ id: replyId, actions: waiting, continues: false, screen: null, itemId: null, asked: '' }, true);
}

function chooseItemsForAyla() {
  picksForAyla.value = true;
  pickerRef.value?.open();
}

/** Items from the picker: for the conversation from here on, and after "Kies zelf" Ayla hears it and goes on. */
function pickItems(items: VaultItem[]) {
  const answersAyla = picksForAyla.value;
  picksForAyla.value = false;
  conversation.attachItems(items, answersAyla);
  if (answersAyla && items.length) send(AYLA_USE_CHOSEN(items.length));
  else composerRef.value?.focus();
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Carries out Ayla's actions (iOS run): each shows as a step; what failed, or a job too big for one answer, goes back
 * to her for a round of her own; and the page her actions open comes last, so the steps are seen first.
 */
async function runActions(request: AylaActionRequest, isConfirmed = false) {
  const chatId = conversationId.value;
  const run = await aylaActions.run(request.actions, chatId);
  if (!run) return;
  const hasFailed = run.results.some((result) => !result.ok);
  const hasMore = request.continues && request.actions.length >= AYLA_STEPS_PER_ROUND;
  const words = run.said.join(' ');
  // Reading evidence is the start of her answer: with the files she goes on at once, also after your Ja (iOS).
  if (((hasMore || hasFailed) && !isConfirmed) || run.attachments.length) {
    await pause(500);
    await conversation.continueAfter(run.results, words || null, aylaActions.appState(chatId), run.attachments);
  } else if (words) {
    conversation.say(words);
  }
  const screenRoute = request.screen ? getScreenRoute(request.screen) : null;
  const itemId = run.opens ? null : await conversation.itemToOpen(request, request.asked);
  const opens =
    run.opens ??
    (itemId ? evidencePage(itemId, chatId) : null) ??
    (screenRoute && hasPageAt(router.getRoutes(), screenRoute.path)
      ? screenRoute.path === '/' ? screenRoute.path : placeWithChat(screenRoute.path, { path: screenRoute.path, query: {} }, chatId)
      : null);
  // Another chat or page was opened by the user meanwhile: her page no longer follows.
  if (!opens || conversationId.value !== chatId) return;
  await pause(hasFailed || words ? 2500 : 900);
  if (conversationId.value === chatId) await navigateTo(opens);
}

/**
 * Ja to adding it to the vault (iOS addEvidenceForUser): Ayla reads the chat's files and saves the item herself. The form
 * only opens, already filled in, when something required is missing, she sees more than one item, or it fails; without
 * files there is nothing for her to read, so the form opens as before.
 */
/** The files Ayla named for this item; else the ones from the latest message with files (what she just looked at). */
async function itemFiles(chatItem?: AylaVaultItemProposal) {
  const named = new Set(chatItem?.attachments ?? []);
  const namedFiles = (await chatFilesOf(conversationId.value)).filter((file) => named.has(file.name));
  return namedFiles.length ? namedFiles : await latestChatFiles(conversationId.value);
}

/** "Zelf invullen": the form opens empty with the chat's files attached; Ayla reads and fills in nothing. */
async function fillMyself(chatItem?: AylaVaultItemProposal) {
  const files = await itemFiles(chatItem);
  vaultAdd.open({ documents: files, fillsMyself: true });
}

/** The look step is done: only now does Ayla hear it is in the vault, and she asks what is next. */
function finishLook() {
  const added = lastAdded.value;
  missingLook.value = null;
  if (added) send(AYLA_VAULT_ADDED_MESSAGE(added.title, added.files));
}

async function addToVault(label: string, suggestedSkills: string[], chatItem?: AylaVaultItemProposal) {
  if (isSavingToVault.value) return;
  // The loader shows at once; looking up the files happens behind it.
  isSavingToVault.value = true;
  const files = await itemFiles(chatItem);
  if (!files.length && !chatItem?.title) {
    isSavingToVault.value = false;
    vaultAdd.open({ suggestedSkills });
    send(label);
    return;
  }
  const result = await vaultAdd.saveFromChat(files, suggestedSkills, chatItem);
  isSavingToVault.value = false;
  if (result.status === 'saved') {
    lastAdded.value = { itemId: result.itemId, title: result.title, files: files.map((file) => file.name) };
    // These files are in the vault now: they no longer go along with the next questions.
    clearLatestChatFiles(conversationId.value);
    // No logo or cover: the tray asks for them first; Ayla hears it is saved once that is done.
    if (!result.hasLogo || !result.hasCover) missingLook.value = { logo: !result.hasLogo, cover: !result.hasCover };
    else send(AYLA_VAULT_ADDED_MESSAGE(result.title, lastAdded.value?.files));
  } else {
    vaultAdd.open({ suggestedSkills, documents: files, prefill: result.prefill });
  }
}

/** Ja to Ayla's follow-up: photos for the item, or asking someone to confirm it. False when it is neither. */
function answerFollowUp(label: string) {
  const question = (lastQuestionSentence(latestAnswer.value?.text ?? '') ?? '').toLowerCase();
  if (question.includes('foto')) {
    followUpProblem.value = null;
    followUpPhotosRef.value?.click();
    return true;
  }
  if (question.includes('bevestig') && lastAdded.value) {
    confirmItemId.value = lastAdded.value.itemId;
    send(label);
    return true;
  }
  return false;
}

function pickLook(role: 'logo' | 'cover') {
  lookRole.value = role;
  followUpProblem.value = null;
  lookPickerRef.value?.click();
}

/** The picture you chose becomes the logo or the cover of the item that was just added. */
async function addLook(event: Event) {
  const input = event.target as HTMLInputElement;
  const picture = input.files?.[0];
  input.value = '';
  const added = lastAdded.value;
  if (!picture || !added || !missingLook.value) return;
  try {
    await vault.attach(added.itemId, picture, lookRole.value);
    missingLook.value = { ...missingLook.value, [lookRole.value]: false };
    vault.load();
    if (!missingLook.value.logo && !missingLook.value.cover) finishLook();
  } catch {
    followUpProblem.value = AYLA_LOOK_FAILED;
  }
}

/** The chosen photos go with the item that was just added, and Ayla hears how many. */
async function addFollowUpPhotos(event: Event) {
  const input = event.target as HTMLInputElement;
  const photos = Array.from(input.files ?? []);
  input.value = '';
  const added = lastAdded.value;
  if (!photos.length || !added) return;
  isSavingToVault.value = true;
  let count = 0;
  for (const photo of photos.slice(0, MAX_DOCUMENTS)) {
    try {
      await vault.attach(added.itemId, photo, 'document');
      count += 1;
    } catch {
      followUpProblem.value = AYLA_PHOTOS_FAILED;
    }
  }
  isSavingToVault.value = false;
  if (!count) return;
  vault.load();
  send(AYLA_PHOTOS_ADDED(count, added.title));
}

function rememberFiles(sent: AylaAttachment[]) {
  const files = sent.map(fileOfAttachment).filter((file): file is File => file !== null);
  rememberChatFiles(conversationId.value, files);
}

function clearItemContext() {
  conversation.clearItemContext();
  composerRef.value?.focus();
}

function openFilePicker() {
  composerRef.value?.openFilePicker();
}

// The actions of an answer that just came in are carried out once, on whichever screen the chat is open.
watch(
  conversation.actionRequest,
  (request) => {
    if (!request) return;
    const taken = conversation.takeActionRequest();
    if (taken) runActions(taken);
  },
  { immediate: true },
);
// "Laten verifiëren" for evidence, asked of Ayla: the form opens here; the user chooses who and sends it.
watch(
  aylaActions.verifyItemId,
  (itemId) => {
    if (!itemId) return;
    confirmItemId.value = itemId;
    aylaActions.verifyItemId.value = null;
  },
  { immediate: true },
);

watch(conversationId, (id, previousId) => {
  // What was added is kept with the chat it was said in (by its id); another chat shows nothing of it.
  if (previousId !== null || id === null) missingLook.value = null;
  // A new chat starts without files and without anything added.
  if (id === null) lastAdded.value = null;
  if (id === null) forgetNewChatFiles();
  // Moving from the home screen to the new chat keeps what is being typed.
  if (previousId === null && id && text.value) return;
  text.value = readDraft(id);
});
watch(text, (value) => saveDraft(conversationId.value, value));
// "Nieuwe chat": the cursor goes into the chatbox, ready for the first question.
watch(conversation.newChatCount, async () => {
  await nextTick();
  composerRef.value?.focus();
});
watch(conversation.questionToEdit, async (question) => {
  if (question === null) return;
  text.value = question;
  conversation.questionToEdit.value = null;
  await nextTick();
  composerRef.value?.focus();
});

function sendVacancyQuestion() {
  // After the page around this chat has started or opened its conversation.
  setTimeout(() => {
    if (props.screen) return;
    const question = vacancyChat.takePending();
    if (question) send(question);
  }, VACANCY_QUESTION_DELAY_MS);
}
watch(() => vacancyChat.state.value.pending?.id, (id) => id && sendVacancyQuestion());

// A question the Plan page asks for you ("Laat Ayla nakijken"): sent once its chat is open here, or from the start page
// for a new chat in the plan. Never from a chat that sits on another screen.
watch(
  [conversationId, () => state.value.loadStatus, () => plans.state.value.askAtOnce, newChatPlan],
  () => {
    const ask = plans.state.value.askAtOnce;
    if (!ask || props.screen || state.value.loadStatus !== 'ready' || state.value.isWriting) return;
    if (ask.conversationId !== conversationId.value) return;
    if (!ask.conversationId && !newChatPlan.value) return;
    plans.state.value.askAtOnce = null;
    // Not during the mount: the start page clears the chat when it mounts, after this, and would drop the answer.
    setTimeout(() => send(ask.text));
  },
  { immediate: true },
);

// A mail Ayla wrote: it opens filled in, and you send it yourself.
const isMailOpen = computed({
  get: () => aylaActions.mailRequest.value !== null,
  set: (open) => {
    if (!open) aylaActions.mailRequest.value = null;
  },
});

onMounted(() => {
  voice.setInstructionHandler(runAppCommand);
  aylaActions.loadAppState();
  if (vacancyChat.state.value.pending) sendVacancyQuestion();
  text.value = readDraft(conversationId.value);
  // A step to talk through: its question is ready in the chatbox.
  const prompt = conversationId.value ? null : plans.state.value.newChat?.prompt;
  if (prompt && !text.value.trim()) text.value = prompt;
  if (plans.state.value.newChat) plans.state.value.newChat = { ...plans.state.value.newChat, prompt: null };
  if (plans.state.value.newChat && plans.state.value.status === 'idle') plans.load(true);
  // "Open leidinggevende plus" is looked up in the vault: it is read now, so the instruction is carried out at once.
  if (vault.state.value.status !== 'ready') vault.load();
  // The memory cards under replies need the notes the user already has.
  if (memory.state.value.status === 'idle') memory.load();
});

// Leaving the home screen for another page drops the choice; arriving from a chat on the way to it keeps it.
// useRoute() is still the route of the page that is closing; the router knows where we are going.
onBeforeUnmount(() => {
  voice.setInstructionHandler(null);
  if (router.currentRoute.value.path !== '/') {
    projects.state.value.newChatProjectId = null;
    lock.state.value.isNewChatLocked = false;
    plans.state.value.newChat = null;
    if (!plans.state.value.askAtOnce?.conversationId) plans.state.value.askAtOnce = null;
  }
});

defineExpose({ openFilePicker });
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col" :style="isFloating ? { '--ayla-float-height': `${floatHeight + 24}px` } : undefined">
    <!-- On a screen such as the vault or Meldingen the page stays; the conversation shows in the chat list and above the chatbox. -->
    <AylaCanvas
      v-if="!isFloating && (hasMessages || isReadingFiles)"
      :latest-answer="latestAnswer"
      :is-writing="state.isWriting"
      :is-reading-files="isReadingFiles"
      :conversation-id="conversationId"
      :evidence="{ isAdded: Boolean(lastAdded && missingLook), isSaving: isSavingToVault, hidesChoices: isVaultOffer && Boolean(trayQuestion) }"
      @add-evidence="addToVault(AYLA_FILL_BY_AYLA, getSuggestedSkills(latestAnswer?.reply), latestAnswer?.reply?.proposedAction?.vaultItem)"
      @fill-evidence="fillMyself(latestAnswer?.reply?.proposedAction?.vaultItem)"
    />
    <slot v-else name="empty" />

    <!-- Over a screen such as the vault, the chatbox floats: what is behind it stays visible around it. -->
    <div
      ref="floating"
      :class="
        isFloating
          ? [
              'pointer-events-none absolute inset-x-0 bottom-0 *:pointer-events-auto',
              // Over the vault, the chatbox always has a fade behind it (white, or the dark page), so the cards never show through.
              'bg-linear-to-t from-white from-75% to-transparent pt-12 pb-4',
            ]
          : hasComposerOnTop
            ? 'relative pb-4'
            : 'relative pb-4'
      "
      class="flex flex-col items-center px-4"
    >
      <!-- Only while talking is on: Ayla's small orb, above her answer and the text field. -->
      <AylaVoiceDock v-if="voice.isActive.value" class="relative mb-3" />
      <!-- While Ayla saves, above her message, where the chat goes on. -->
      <AylaPixelLoader v-if="isSavingToVault" class="relative mb-4" mode="thinking" :label="AYLA_VAULT_SAVING" />
      <Transition name="motion-rise">
        <AylaActivityPill v-if="actionSteps.length" class="relative mb-2.5" :steps="actionSteps" />
      </Transition>
      <AylaLatestBubble
        v-if="latestAnswer?.text && !(missingLook && lastAdded)"
        :key="latestAnswer.id"
        class="relative mb-2.5"
        :message="latestAnswer"
        :question="openQuestion?.text"
        :can-answer-again="!state.isWriting"
        @answer-again="conversation.changeLastTurn('answerAgain')"
      />
      <AylaPixelLoader
        v-if="(isThinking || state.activity) && !isReadingAttachment && !voice.isActive.value"
        class="relative mb-10.25"
        mode="thinking"
        :label="state.activity ?? AYLA_THINKING"
      />
      <div v-if="errorMessage" class="relative mb-6 flex flex-col items-center gap-3 px-4">
        <AylaPixelLoader mode="failed" :label="errorMessage" />
        <NuxtLink
          v-if="errorAction"
          :to="errorAction.to"
          class="relative rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {{ errorAction.label }}
        </NuxtLink>
      </div>
      <AylaNotice v-if="followUpProblem" class="relative mb-3 w-full max-w-147.75" :message="followUpProblem" />
      <AylaNotice v-if="voice.session.value.problem" class="relative mb-3 w-full max-w-147.75" :message="voice.session.value.problem" />
      <AylaNotice
        v-if="conversation.redoError.value"
        class="relative mb-3 w-full max-w-147.75"
        :message="conversation.redoError.value"
      />

      <AylaContextChip
        v-if="newChatProject && !hasComposerOnTop"
        class="relative mb-2.5"
        :title="newChatProject.name"
        :label="getProjectChipLabel(newChatProject.name)"
        icon="folder"
        :look="projectLook(newChatProject)"
        @clear="projects.state.value.newChatProjectId = null"
      />
      <AylaContextChip
        v-if="newChatPlan && !hasComposerOnTop"
        class="relative mb-2.5"
        :title="newChatPlan.name"
        :label="PLAN_IN_PLAN(newChatPlan.name)"
        icon="plan"
        @clear="plans.state.value.newChat = null"
      />
      <AylaContextChip
        v-else-if="isNewChatLocked && !hasComposerOnTop"
        class="relative mb-2.5"
        :title="AYLA_LOCKED_CHATS"
        :label="AYLA_LOCKED_CHIP"
        icon="lock"
        @clear="lock.state.value.isNewChatLocked = false"
      />
      <AylaContextChip
        v-if="itemContext"
        class="relative mb-2.5"
        :title="itemContext.title"
        :label="itemContext.itemIds ? itemContext.title : undefined"
        @clear="clearItemContext"
      />
      <Transition name="tray-swap" mode="out-in">
      <AylaOnboardingPrompt v-if="showsOnboardingPrompt" key="onboarding" class="relative" />
      <AylaChoiceBar
        v-else-if="trayQuestion && !voice.isActive.value"
        :key="`choices-${latestAnswer?.id ?? ''}-${trayQuestion.choices.map((choice) => choice.id).join('-')}-${trayQuestion.caption ? 'c' : ''}`"
        class="relative"
        :question="trayQuestion.text"
        :choices="trayQuestion.choices"
        :caption="trayQuestion.caption"
        @choose="choose"
      />
      <AylaComposer
        v-else
        ref="composer"
        v-model:text="text"
        v-model:attachments="attachments"
        class="relative"
        :variant="hasMessages || screen || seeing || hasComposerOnTop ? 'chat' : 'home'"
        :context-label="screenPill?.label"
        :context-icon="screenPill?.icon"
        :placeholder="placeholder"
        :is-plain="hasComposerOnTop"
        :is-writing="state.isWriting"
        :is-talking="voice.isActive.value"
        :is-muted="voice.session.value.isMuted"
        @send="voice.isActive.value ? sendWhileTalking() : sendTyped(text, $event)"
        @stop="conversation.stop"
        @talk="voice.start"
        @mute="voice.toggleMute"
        @stop-talking="voice.stop"
        @reading-files="isComposerReading = $event"
        @pick-item="picksForAyla = false; pickerRef?.open()"
        @pick-plan="isPickingPlan = true"
      >
        <template v-if="!screen && hasMessages" #task>
          <VacancyTrayStrip />
        </template>
      </AylaComposer>
      </Transition>
      <p v-if="!hasComposerOnTop" class="relative mt-2 text-center text-xs text-muted">{{ AYLA_DISCLAIMER }}</p>
    </div>

    <input
      ref="followUpPhotos"
      type="file"
      multiple
      accept="image/*"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      @change="addFollowUpPhotos"
    />
    <input
      ref="lookPicker"
      type="file"
      :accept="VAULT_COVER_ACCEPT"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      @change="addLook"
    />
    <VaultRequestDialog :item-id="confirmItemId" @close="confirmItemId = null" />
    <VaultItemEditDialog :item-id="aylaActions.editRequest.value?.itemId ?? null" :changes="aylaActions.editRequest.value?.changes" @close="aylaActions.editRequest.value = null" />
    <EmailComposeDialog v-model:open="isMailOpen" :prefill="aylaActions.mailRequest.value" @sent="aylaActions.mailRequest.value = null" />
    <AylaVaultPicker ref="picker" @pick="pickItems" />
    <PlanPickerDialog v-model:open="isPickingPlan" :conversation-id="conversationId" @new-plan="isCreatingPlan = true" />
    <PlanEditorDialog v-model:open="isCreatingPlan" :plan="null" @created="joinNewPlan" />
    <PlanProposalDialog
      v-model:open="isProposingSteps"
      :plan="proposalPlan"
      @add="proposalPlan && plans.addPlanSteps(proposalPlan.id, $event)"
    />

    <!-- Announces Ayla's answer once it is complete, not every word while she writes. -->
    <p class="sr-only" aria-live="polite">{{ state.announcement }}</p>
  </div>
</template>
