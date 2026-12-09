import type { RouteLocationRaw } from 'vue-router';
import type { AylaActionResult, AylaAppAction, AylaAppState, AylaAttachment, Vacancy } from '~/types/ayla';
import type { ApplyStatus } from '~/types/apply';
import type { AylaActionStep, CalendarMoment } from '~/utils/ayla/aylaActions';
import type { Plan, PlanStepStatus } from '~/types/plan';
import type { ShareDays, ShareSelection, ShareTemplate } from '~/types/share';
import type { VaultItem } from '~/types/vault';
import type { FairInvitation } from '~/composables/notifications/useFairInvitations';
import type { PaveLanguage } from '~/utils/settings/language';

type Outcome = { ok: true; said?: string } | { ok: false; said: string };

interface ActionSteps {
  conversationId: string | null;
  steps: AylaActionStep[];
}

export interface AylaActionRun {
  results: AylaActionResult[];
  // What the app says itself: what could not be done, or what the user should know about a step.
  said: string[];
  // The page her actions open, once they are all done; null when none does.
  opens: RouteLocationRaw | null;
  // The files of evidence she was let into (readEvidence): they go with her next round, read in this browser, and are not kept.
  attachments: AylaAttachment[];
}

/** What Ayla set up on Profiel en delen; the page opens it and you confirm yourself (iOS AylaShareCommand). */
export type AylaProfileRequest =
  | { kind: 'share'; who: string; days: ShareDays | null }
  | { kind: 'stop'; shareId: string }
  | { kind: 'selection'; selection: ShareSelection };

/** An appointment Ayla put ready for a calendar of your own, shown as a card under her answer. */
export interface AylaCalendarEvent {
  conversationId: string | null;
  title: string;
  moment: CalendarMoment;
}

const DONE: Outcome = { ok: true };
const failed = (said: string): Outcome => ({ ok: false, said });
const STEP_PAUSE_MS = 700;
const TEXT_SIZES = ['small', 'normal', 'large'] as const;
const PLAN_STEP_STATUSES: PlanStepStatus[] = ['done', 'active', 'skipped', 'upcoming'];
const LANGUAGES: PaveLanguage[] = ['nl', 'en', 'pap'];
const APPLY_STATUSES: ApplyStatus[] = ['concept', 'sent', 'interview', 'offer', 'rejected'];
const MAX_READ_FILES = 4;
const CHAT_PATHS = /^\/($|ayla\/(?!geheugen))/;

/** A place in a list as she counts it ("1" is the first, "last" the last one), as the app counts it (0, -1). */
function placeOf(value: string): number | null {
  const said = value.toLowerCase();
  if (said === 'last' || said === 'laatste') return -1;
  const number = Number(said);
  return Number.isInteger(number) && number >= 1 ? number - 1 : null;
}

/** The share duration closest to the days she named. */
function nearestShareDays(target: string | undefined): ShareDays | null {
  const days = Number((target ?? '').replace(/\D/g, ''));
  if (!days) return null;
  return SHARE_DAYS.reduce((best, option) => (Math.abs(option - days) < Math.abs(best - days) ? option : best));
}

/** What kind of recipient a selection is for, from its name (iOS makeSelection). */
function selectionTemplate(name: string): ShareTemplate {
  const lowered = name.toLowerCase();
  if (lowered.includes('beurs')) return 'fair';
  return ['opleiding', 'school', 'studie', 'study'].some((word) => lowered.includes(word)) ? 'education' : 'employer';
}

/** The talk of an invitation as a moment on your own clock. */
function talkMoment(invitedFor: string): CalendarMoment {
  const date = new Date(invitedFor);
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), time: { hour: date.getHours(), minute: date.getMinutes() }, repeats: null };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
// One run at a time, whichever screen started it: a newer run or a new question takes over.
let runToken = 0;

/**
 * Carries out what Ayla chose to do in the app (iOS AylaChatScreen.perform), one thing after the other, with a line
 * per step so the user can follow her. Only what the web really does is here; the server sends nothing else.
 */
export function useAylaActions() {
  const router = useRouter();
  const supabase = useUntypedSupabase();
  const vault = useVault();
  const plans = usePlans();
  const chats = useAylaChats();
  const projects = useAylaProjects();
  const memory = useAylaMemory();
  const personal = usePersonalisation();
  const display = useDisplayMode();
  const font = useFontStyle();
  const language = useLanguage();
  const voiceText = useAylaVoiceText();
  const auth = useAuth();
  const route = useRoute();
  const conversation = useAylaConversation();
  const chatVacancies = useChatVacancies();
  const savedVacancies = useSavedVacancies();
  const applicationVacancies = useApplicationVacancies();
  const vacancyChat = useVacancyChat();
  const applications = useApplications();
  const sharing = useSharing();
  const fair = useFairInvitations();
  const sources = useAylaProjectSources();
  const email = useEmail();
  const { onScreen } = useAylaOnScreen();

  const shown = useState<ActionSteps>('ayla-action-steps', () => ({ conversationId: null, steps: [] }));
  // The evidence whose verification form Ayla opened; the chat shows the form and clears this.
  const verifyItemId = useState<string | null>('ayla-action-verify-item', () => null);
  // The evidence whose form Ayla opened with her changes in it (editEvidence); the chat shows the form and clears this.
  const editRequest = useState<{ itemId: string; changes: string | null } | null>('ayla-action-edit-item', () => null);
  // What she set up on Profiel en delen; that page takes it.
  const profileRequest = useState<AylaProfileRequest | null>('ayla-action-profile', () => null);
  // A new mail she wrote (writeMail): the chat opens it, you read, change and send it yourself.
  const mailRequest = useState<{ to: string; subject: string; text: string } | null>('ayla-action-mail', () => null);
  // Talks of the fair she put ready for your calendar, until the next question.
  const calendar = useState<AylaCalendarEvent[]>('ayla-action-calendar', () => []);
  // The evidence whose files she was let into, per chat, so she need not ask again (app.readFiles).
  const readFiles = useState<Record<string, string[]>>('ayla-action-read-files', () => ({}));
  const isAppStateLoaded = useState('ayla-action-app-state-loaded', () => false);

  function clearSteps() {
    runToken += 1;
    shown.value = { conversationId: null, steps: [] };
    calendar.value = [];
  }

  function calendarFor(conversationId: string | null) {
    return calendar.value.filter((event) => event.conversationId === conversationId);
  }

  /** The applications and the fair's invitations, so Ayla knows them by name (app.applications, app.invitations). */
  async function loadAppState() {
    if (isAppStateLoaded.value) return;
    isAppStateLoaded.value = true;
    await Promise.all([applications.state.value.status === 'idle' ? applications.load() : null, fair.load()]);
  }

  function stepsFor(conversationId: string | null) {
    return shown.value.conversationId === conversationId ? shown.value.steps : [];
  }

  function hasPage(path: string) {
    return router.resolve(path).matched.length > 0;
  }

  /** What her actions look things up in; a chat that started with this very answer is not in the list yet. */
  async function ready(conversationId: string | null) {
    const loads: Promise<unknown>[] = [];
    if (vault.state.value.status !== 'ready') loads.push(vault.load());
    if (plans.state.value.status === 'idle') loads.push(plans.load(true));
    const isChatKnown = !conversationId || chats.state.value.conversations.some((entry) => entry.id === conversationId);
    if (chats.state.value.status === 'idle' || !isChatKnown) loads.push(chats.load());
    if (projects.state.value.status === 'idle') loads.push(projects.load());
    if (memory.state.value.status === 'idle') loads.push(memory.load());
    if (savedVacancies.state.value.status === 'idle') loads.push(savedVacancies.load(true));
    await Promise.all(loads);
  }

  const activePlans = () => plans.activePlans.value;
  const namedPlans = () => activePlans().map((plan) => ({ id: plan.id, name: plan.name, plan }));

  function planNamed(name: string | undefined, conversationId: string | null): Plan | null {
    // "Dit plan", or no name at all: the plan that is open on the page comes first.
    const open = activePlans().find((plan) => plan.id === onScreen.value.planId);
    if (open && (!name || meansOnScreen(name))) return open;
    if (!name || meansOnScreen(name)) return plans.planOfConversation(conversationId) ?? (activePlans().length === 1 ? activePlans()[0]! : null);
    return bestNamed(name, namedPlans())?.plan ?? null;
  }

  /** A step by its title: in the plan of this chat first, then in every plan that is still going. */
  function stepNamed(title: string | undefined, conversationId: string | null) {
    const own = plans.planOfConversation(conversationId);
    const ordered = own ? [own, ...activePlans().filter((plan) => plan.id !== own.id)] : activePlans();
    for (const plan of ordered) {
      const step = bestNamed(title, plan.steps.map((entry) => ({ id: entry.id, name: entry.title, step: entry })))?.step;
      if (step) return { plan, step };
    }
    return null;
  }

  function itemNamed(title: string | undefined, items: VaultItem[] = vault.state.value.items) {
    // "Dit": the piece of evidence that is open on the page.
    if (meansOnScreen(title)) return items.find((item) => item.id === onScreen.value.itemId) ?? null;
    return bestNamed(title, items.map((item) => ({ id: item.id, name: item.title, item })))?.item ?? null;
  }

  function folderNamed(name: string | undefined) {
    if (meansOnScreen(name)) {
      const open = vault.state.value.folders.find((folder) => folder.id === onScreen.value.folderId);
      return open ? { id: open.id, name: open.name } : null;
    }
    return bestNamed(name, vault.state.value.folders.map((folder) => ({ id: folder.id, name: folder.name }))) ?? null;
  }

  /** A page Ayla's chat sits on, with this chat still beside it, so the conversation goes on there. */
  function withChat(path: string, query: Record<string, string>, conversationId: string | null): RouteLocationRaw {
    return { path, query: { ...query, ...(conversationId ? { chat: conversationId } : {}) } };
  }

  /** The vault with this folder open; the chat stays beside it. */
  function folderPage(folderId: string, conversationId: string | null): RouteLocationRaw {
    return withChat('/kluis', { map: folderId }, conversationId);
  }

  /** A vacancy on the cards of this chat by its place; null when she named no place. */
  function shownVacancy(value: string): { vacancy: Vacancy } | { problem: string } | null {
    const place = placeOf(value);
    if (place === null) return null;
    const list = chatVacancies.vacancies.value;
    if (!list.length) return { problem: AYLA_ACTION_NO_VACANCIES };
    const vacancy = list[place === -1 ? list.length - 1 : place];
    return vacancy ? { vacancy } : { problem: AYLA_ACTION_TOO_FEW_VACANCIES(list.length) };
  }

  /** The vacancy she means: by place on the cards, by its job or company, the one that is open, or the only one shown. */
  async function vacancyMeant(action: AylaAppAction): Promise<{ vacancy: Vacancy } | { problem: string } | null> {
    const byPlace = shownVacancy(action.value ?? '');
    if (byPlace) return byPlace;
    if (action.target) {
      await applicationVacancies.load();
      const all = [...chatVacancies.vacancies.value, ...savedVacancies.vacancies.value, ...applicationVacancies.vacancies.value];
      // The same vacancy on the cards and among the saved ones is one vacancy, not two that fit equally well.
      const known = all.filter((vacancy, index) => all.findIndex((other) => other.id === vacancy.id) === index);
      const named = bestNamed(action.target, known.map((vacancy) => ({ id: vacancy.id, name: `${vacancy.title} ${vacancy.company}`, vacancy })));
      if (named) return { vacancy: named.vacancy };
    }
    const open = vacancyChat.state.value.open ?? chatVacancies.opened.value;
    if (open) return { vacancy: open };
    const list = chatVacancies.vacancies.value;
    return list.length === 1 ? { vacancy: list[0]! } : null;
  }

  /** An invitation of the fair by the employer's name or the job (iOS AylaPlanActions.invitation). */
  function invitationNamed(name: string | undefined): FairInvitation | null {
    const invited = fair.invitations.value;
    if (invited.length === 1 && !name) return invited[0]!;
    return bestNamed(name, invited.map((invitation) => ({ id: invitation.id, name: `${invitation.employerName} ${invitation.vacancyTitle}`, invitation })))?.invitation ?? null;
  }

  function projectMeant(name: string | undefined, conversationId: string | null) {
    if (name) return bestNamed(name, projects.state.value.projects);
    const here = conversationId ? projects.state.value.chatProjects[conversationId] : undefined;
    return here ? (projects.state.value.projects.find((project) => project.id === here) ?? null) : null;
  }

  function chatFileNamed(files: File[], value: string) {
    if (['last', 'laatste', ''].includes(value.toLowerCase())) return files.at(-1) ?? null;
    const found = bestNamed(value, files.map((file, index) => ({ id: String(index), name: file.name })));
    return found ? files[Number(found.id)]! : null;
  }

  /** A mail conversation by the sender's name or the subject; "laatste" is the newest. */
  function threadNamed(words: string | undefined) {
    const threads = email.threads.value;
    const newest = () => [...threads].sort((a, b) => (latestMessage(b)?.date ?? '').localeCompare(latestMessage(a)?.date ?? ''))[0] ?? null;
    if (!words || ['laatste', 'last', 'nieuwste'].includes(words.toLowerCase())) return newest();
    return bestNamed(words, threads.map((thread) => ({ id: thread.id, name: `${participantNames(thread)} ${threadSubject(thread)}` })));
  }

  /** The files of evidence as Ayla reads them, in this browser: at most four, documents first, then the cover. */
  async function readItemFiles(item: VaultItem): Promise<AylaAttachment[] | null> {
    const files = [...item.files.filter((file) => file.role === 'document'), ...item.files.filter((file) => file.role === 'cover')].slice(0, MAX_READ_FILES);
    if (!files.length) return null;
    const read: AylaAttachment[] = [];
    for (const file of files) {
      const url = await vault.readFile(file);
      if (!url) continue;
      try {
        const blob = await (await fetch(url)).blob();
        const { attachment } = await readAttachment(new File([blob], file.name, { type: file.mimeType || blob.type }), {
          imagesSoFar: read.filter((entry) => entry.image).length,
        });
        if (attachment) read.push(attachment);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return read;
  }

  /** The text of her answer that put the mail ready: she wrote the mail itself there. */
  function mailText() {
    const messages = conversation.state.value.messages;
    return [...messages].reverse().find((message) => message.role === 'ayla' && message.reply?.actions?.some((action) => action.do === 'writeMail'))?.text ?? '';
  }

  async function findApplication(name: string | undefined) {
    const { data, error } = await supabase.from('application_drafts').select('id,draft').is('deleted_at', null);
    if (error || !data) return null;
    const drafts = (data as { id: string; draft: { vacancy?: { title?: string; company?: string } } | null }[])
      .filter((row) => row.draft)
      .map((row) => ({ id: row.id, name: `${row.draft?.vacancy?.title ?? ''} ${row.draft?.vacancy?.company ?? ''}`.trim() }));
    return bestNamed(name, drafts) ?? (drafts.length === 1 && !name ? drafts[0]! : null);
  }

  /** One action: what came of it, and the page it opens when the whole round is done. */
  async function perform(
    action: AylaAppAction,
    conversationId: string | null,
  ): Promise<{ outcome: Outcome; opens?: RouteLocationRaw; attachments?: AylaAttachment[] }> {
    const target = action.target;
    const value = action.value ?? '';
    const isOn = actionIsOn(action);
    const open = (path: string, to: RouteLocationRaw = path) =>
      hasPage(path) ? { outcome: DONE, opens: to } : { outcome: failed(AYLA_ACTION_PAGE_MISSING) };
    const chat = conversationId ? (chats.state.value.conversations.find((entry) => entry.id === conversationId) ?? null) : null;
    const changed = (result: { isFailed: boolean }) => ({ outcome: result.isFailed ? failed(AYLA_ACTION_UNAVAILABLE) : DONE });
    const saved = (isSaved: boolean) => ({ outcome: isSaved ? DONE : failed(AYLA_ACTION_UNAVAILABLE) });

    switch (action.do) {
      case 'openSettingsPage': {
        const path = AYLA_SETTINGS_PAGES[value.toLowerCase()];
        return path ? open(path, withChat(path, {}, conversationId)) : { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
      }
      case 'openMemory': return open(MEMORY_PAGE_PATH);
      case 'openNotifications': return open(AYLA_NOTIFICATIONS_PATH, withChat(AYLA_NOTIFICATIONS_PATH, {}, conversationId));
      case 'openSavedVacancies': return open(AYLA_VACANCIES_PATH, withChat(AYLA_VACANCIES_PATH, { tab: 'bewaard' }, conversationId));
      case 'openApplications': return open(AYLA_VACANCIES_PATH, withChat(AYLA_VACANCIES_PATH, { tab: 'sollicitaties' }, conversationId));
      case 'showShares': return open(AYLA_PROFILE_PATH, withChat(AYLA_PROFILE_PATH, {}, conversationId));
      case 'openApplication': {
        // By its job or company first; a place on the cards means that vacancy (iOS: known ?? counted ?? on the cards).
        const byPlace = target ? null : shownVacancy(value);
        const found = byPlace ? null : await findApplication(target);
        if (found) return open(AYLA_APPLICATION_PATH(found.id), withChat(AYLA_APPLICATION_PATH(found.id), {}, conversationId));
        // None yet: the CV maker starts one for the vacancy she means (iOS model.request(.application)).
        const meant = byPlace ?? (await vacancyMeant(action));
        if (meant && 'problem' in meant) return { outcome: failed(meant.problem) };
        if (!meant) {
          // A job or company PAVE has not seen: the form for a new application, with it filled in (iOS .newApplication).
          const company = applyCompanyFromWords(target);
          if (!company) return { outcome: failed(AYLA_ACTION_NO_APPLICATION) };
          return open(APPLY_NEW_ROUTE, { path: APPLY_NEW_ROUTE, query: { zelf: '1', bedrijf: company } });
        }
        const existing = await findApplication(`${meant.vacancy.title} ${meant.vacancy.company}`);
        if (existing && existing.id === meant.vacancy.id) return open(AYLA_APPLICATION_PATH(existing.id), withChat(AYLA_APPLICATION_PATH(existing.id), {}, conversationId));
        try {
          sessionStorage.setItem(VACANCY_APPLY_STORAGE_KEY, JSON.stringify(meant.vacancy));
        } catch {
          return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        }
        return open(VACANCY_APPLY_PATH);
      }
      case 'openVacancy': {
        const meant = shownVacancy(value);
        if (!meant) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        if ('problem' in meant) return { outcome: failed(meant.problem) };
        const chatPath = conversationId ? `/ayla/${conversationId}` : '/';
        return { outcome: DONE, opens: { path: chatPath, query: { vacature: meant.vacancy.id } } };
      }
      case 'saveVacancy': {
        const meant = await vacancyMeant({ ...action, target: undefined });
        if (!meant) return { outcome: failed(chatVacancies.vacancies.value.length ? AYLA_ACTION_WHICH_VACANCY : AYLA_ACTION_NO_VACANCIES) };
        if ('problem' in meant) return { outcome: failed(meant.problem) };
        const { vacancy } = meant;
        if (savedVacancies.isSaved(vacancy)) return { outcome: { ok: true, said: AYLA_ACTION_VACANCY_SAVED_BEFORE(vacancy.title, vacancy.company) } };
        await savedVacancies.toggle(vacancy);
        return { outcome: savedVacancies.state.value.problem ? failed(AYLA_ACTION_UNAVAILABLE) : DONE };
      }
      case 'makeVacancyPlan': {
        const meant = await vacancyMeant(action);
        if (!meant) return { outcome: failed(AYLA_ACTION_NO_VACANCY_FOR_PLAN) };
        if ('problem' in meant) return { outcome: failed(meant.problem) };
        const existing = plans.planForVacancy(meant.vacancy.id);
        if (existing) return { outcome: { ok: true, said: AYLA_ACTION_PLAN_MADE(existing.name) } };
        const made = await plans.planVacancy(meant.vacancy);
        return { outcome: made ? { ok: true, said: AYLA_ACTION_PLAN_MADE(made.name) } : failed(AYLA_ACTION_UNAVAILABLE) };
      }
      case 'startPractice': {
        const meant = await vacancyMeant({ ...action, value: undefined });
        if (!meant || 'problem' in meant) return { outcome: failed(AYLA_ACTION_NO_APPLICATION_FOUND(target ?? '')) };
        await vacancyChat.runTask('interview', [meant.vacancy], conversationId);
        return { outcome: DONE };
      }
      case 'setApplicationStatus': {
        const status = APPLY_STATUSES.find((entry) => entry === value.toLowerCase());
        if (!status) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        if (applications.state.value.status !== 'ready' && !(await applications.load())) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        const drafts = applications.state.value.drafts;
        const named = drafts.map((draft) => ({ id: draft.vacancy.id, name: `${draft.vacancy.title} ${draft.vacancy.company}`, draft }));
        const draft = bestNamed(target, named)?.draft ?? (drafts.length === 1 && !target ? drafts[0] : null);
        if (!draft) return { outcome: failed(AYLA_ACTION_NO_APPLICATION_FOUND(target ?? '')) };
        const now = swiftNow();
        return saved(await applications.save({ ...draft, tracking: applySetStatus(applyTracking(draft), status, now), updatedAt: now }));
      }
      case 'shareWith':
        if (!value) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        profileRequest.value = { kind: 'share', who: value, days: nearestShareDays(target) };
        return open(AYLA_PROFILE_PATH, withChat(AYLA_PROFILE_PATH, {}, conversationId));
      case 'stopSharing': {
        if (sharing.state.value.status !== 'ready') await sharing.loadShares();
        const wanted = value.toLowerCase();
        const share = sharing.live.value.find((entry) =>
          [entry.recipientOrganisation, entry.recipientName, entry.title]
            .filter((name): name is string => Boolean(name))
            .some((name) => name.toLowerCase().includes(wanted) || wanted.includes(name.toLowerCase())),
        );
        if (!wanted || !share) return { outcome: failed(AYLA_ACTION_NOT_SHARING(value)) };
        profileRequest.value = { kind: 'stop', shareId: share.id };
        return open(AYLA_PROFILE_PATH, withChat(AYLA_PROFILE_PATH, { deel: share.id }, conversationId));
      }
      case 'makeSelection': {
        if (!value.trim()) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        const chosen = (target ?? '').split(',').map((title) => itemNamed(title.trim())).filter((item): item is VaultItem => item !== null);
        const items = chosen.filter((item, index) => chosen.findIndex((other) => other.id === item.id) === index);
        if (!items.length) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        const template = selectionTemplate(value);
        profileRequest.value = {
          kind: 'selection',
          selection: { ...starterSelection(template, [], value.trim()), itemIds: items.map((item) => item.id), fileIds: defaultShareFileIds(items) },
        };
        return open(AYLA_PROFILE_PATH, withChat(AYLA_PROFILE_PATH, {}, conversationId));
      }
      case 'answerInvitation': {
        const answer = value.toLowerCase();
        const isYes = answer === 'yes' || actionIsOn(action) === true;
        if (!isYes && answer !== 'no' && actionIsOn(action) !== false) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        const invitation = invitationNamed(target);
        if (!invitation) return { outcome: failed(AYLA_ACTION_NO_INVITATION(target ?? '')) };
        const { error } = await fair.answer(invitation.id, isYes);
        if (error) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        // Said yes to a talk at a set moment: its calendar file comes under her answer, as the iPhone opens the calendar.
        if (isYes && invitation.invitedFor) {
          calendar.value = [...calendar.value, { conversationId, title: FAIR_CALENDAR_TITLE(invitation.employerName), moment: talkMoment(invitation.invitedFor) }];
        }
        return { outcome: DONE };
      }
      case 'addTalkToCalendar': {
        const invitation = invitationNamed(target);
        if (!invitation) return { outcome: failed(AYLA_ACTION_NO_INVITATION(target ?? '')) };
        if (invitation.answer !== 'accepted' || !invitation.invitedFor) return { outcome: failed(AYLA_ACTION_INVITATION_NOT_ACCEPTED) };
        calendar.value = [...calendar.value, { conversationId, title: FAIR_CALENDAR_TITLE(invitation.employerName), moment: talkMoment(invitation.invitedFor) }];
        return { outcome: DONE };
      }
      case 'editEvidence': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        editRequest.value = { itemId: item.id, changes: action.value ?? null };
        return { outcome: { ok: true, said: AYLA_ACTION_EDIT_OPENED } };
      }
      case 'linkEvidenceToStep': {
        const item = itemNamed(value);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(value)) };
        const found = stepNamed(target, conversationId);
        return found ? saved(await plans.linkEvidence(found.plan.id, found.step.id, item.id)) : { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
      }
      case 'setStepDue': {
        const isNone = ['none', 'geen', ''].includes(value.toLowerCase());
        if (!isNone && !parseCalendarMoment(value)) return { outcome: failed(AYLA_ACTION_BAD_DATE) };
        const found = stepNamed(target, conversationId);
        return found ? saved(await plans.setDue(found.plan.id, found.step.id, isNone ? null : value)) : { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
      }
      case 'moveStep': {
        const found = stepNamed(target, conversationId);
        if (!found) return { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
        const others = found.plan.steps.filter((step) => step.id !== found.step.id);
        const place = value.toLowerCase();
        let beforeId: string | null = null;
        if (['first', 'eerst', 'begin'].includes(place)) beforeId = others[0]?.id ?? null;
        else if (!['last', 'laatst', 'einde', ''].includes(place)) {
          const other = bestNamed(value, others.map((step) => ({ id: step.id, name: step.title })));
          if (!other) return { outcome: failed(AYLA_ACTION_NO_STEP(value)) };
          beforeId = other.id;
        }
        return saved(await plans.moveStepTo(found.plan.id, found.step.id, beforeId));
      }
      case 'addProjectSource': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        const project = projectMeant(action.value, conversationId);
        if (!project) return { outcome: failed(action.value ? AYLA_ACTION_NO_PROJECT(action.value) : AYLA_ACTION_NO_PROJECT_HERE) };
        try {
          // A source is only of use when she may see it; you said yes to that with this action.
          if (!item.aylaAllowedAt) await vault.setAylaAllowed(item.id, true);
        } catch {
          return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        }
        const { isFailed } = await sources.add(project.id, [item.id]);
        if (!isFailed) await vault.load();
        return { outcome: isFailed ? failed(AYLA_ACTION_UNAVAILABLE) : DONE };
      }
      case 'attachToEvidence': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        const file = chatFileNamed(await chatFilesOf(conversationId), value);
        if (!file) return { outcome: failed(AYLA_ACTION_NO_CHAT_FILE) };
        try {
          await vault.attach(item.id, file, 'document');
          await vault.load();
          return { outcome: DONE };
        } catch {
          return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        }
      }
      case 'readEvidence': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        const read = await readItemFiles(item);
        if (!read) return { outcome: failed(AYLA_ACTION_NO_FILES(item.title)) };
        if (!read.length) return { outcome: failed(AYLA_ACTION_FILES_UNREADABLE(item.title)) };
        const key = conversationId ?? '';
        if (!(readFiles.value[key] ?? []).includes(item.title)) readFiles.value = { ...readFiles.value, [key]: [...(readFiles.value[key] ?? []), item.title] };
        return { outcome: DONE, attachments: read };
      }
      case 'openMail': {
        if (email.state.value.status !== 'ready') await email.load();
        if (!email.hasAccount.value) return { outcome: failed(AYLA_ACTION_NO_MAILBOX) };
        const thread = threadNamed(target);
        if (!thread) return { outcome: failed(AYLA_ACTION_NO_MAIL(target ?? '')) };
        return open(AYLA_MESSAGES_PATH, withChat(AYLA_MESSAGES_PATH, { gesprek: thread.id }, conversationId));
      }
      case 'writeMail': {
        const to = target?.includes('@') ? target : '';
        const draft = { to, subject: value, text: mailText() };
        if (email.state.value.status !== 'ready') await email.load();
        if (email.hasAccount.value) {
          mailRequest.value = draft;
        } else {
          const query = new URLSearchParams({ subject: draft.subject, body: draft.text }).toString().replace(/\+/g, '%20');
          window.location.href = `mailto:${encodeURI(to)}?${query}`;
        }
        return { outcome: { ok: true, said: AYLA_ACTION_MAIL_OPENED } };
      }
      case 'back': {
        // Something open beside the chat (a vacancy, a share, a folder) closes first; then the page itself.
        const detail = Object.keys(route.query).filter((key) => key !== 'chat');
        if (detail.length) return { outcome: DONE, opens: { path: route.path, query: conversationId && !CHAT_PATHS.test(route.path) ? { chat: conversationId } : {} } };
        return CHAT_PATHS.test(route.path) ? { outcome: DONE } : { outcome: DONE, opens: conversationId ? `/ayla/${conversationId}` : '/' };
      }
      case 'close':
        return CHAT_PATHS.test(route.path) && !route.query.vacature ? { outcome: DONE } : { outcome: DONE, opens: conversationId ? `/ayla/${conversationId}` : '/' };
      case 'openProject': {
        const project = bestNamed(target, projects.state.value.projects);
        return project ? open(`/project/${project.id}`) : { outcome: failed(AYLA_ACTION_NO_PROJECT(target ?? '')) };
      }
      case 'openFolder': {
        const folder = folderNamed(target);
        if (folder) return { outcome: DONE, opens: folderPage(folder.id, conversationId) };
        // She cannot tell a folder from a piece of evidence by its name: no folder called this, then the evidence called this opens.
        const item = itemNamed(target);
        return item ? { outcome: DONE, opens: evidencePage(item.id, conversationId) } : { outcome: failed(AYLA_ACTION_NO_FOLDER(target ?? '')) };
      }
      case 'openEvidence': {
        const item = itemNamed(target);
        return item ? { outcome: DONE, opens: evidencePage(item.id, conversationId) } : { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
      }
      case 'newChat': return { outcome: DONE, opens: '/' };
      case 'openChat': {
        const found = bestNamed(target, chats.visibleConversations.value.map((entry) => ({ id: entry.id, name: entry.title })));
        return found ? { outcome: DONE, opens: `/ayla/${found.id}` } : { outcome: failed(AYLA_ACTION_NO_CHAT(target ?? '')) };
      }
      case 'renameChat':
        return chat ? changed(await chats.rename(chat.id, value)) : { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
      case 'pinChat':
        if (isOn === null) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        if (!chat) return { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
        return Boolean(chat.pinnedAt) === isOn ? { outcome: DONE } : changed(await chats.setPinned(chat.id, isOn));
      case 'archiveChat':
        return chat ? changed(await chats.setArchived(chat.id, true)) : { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
      case 'setChatExpiry': {
        const days = actionExpiryDays(action);
        if (days === undefined) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        return chat ? changed(await chats.setExpiry(chat.id, days)) : { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
      }
      case 'deleteChat': {
        if (!chat) return { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
        const result = await chats.deleteHidden(chat.id);
        return result.isFailed ? { outcome: failed(AYLA_ACTION_UNAVAILABLE) } : { outcome: DONE, opens: '/' };
      }
      case 'setTheme': {
        const theme = PERSONAL_THEMES.find((entry) => entry.id === value.toLowerCase());
        if (!theme) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        personal.set({ theme: theme.id });
        return { outcome: DONE };
      }
      case 'setTextSize': {
        const now = TEXT_SIZES.indexOf(personal.state.value.textSize);
        const asked = value.toLowerCase() === 'standard' ? 'normal' : value.toLowerCase();
        const next = asked === 'bigger' ? TEXT_SIZES[now + 1] : asked === 'smaller' ? TEXT_SIZES[now - 1] : TEXT_SIZES.find((size) => size === asked);
        if (!next) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        personal.set({ textSize: next });
        return { outcome: DONE };
      }
      case 'setDisplayMode': {
        const mode = (['light', 'dark', 'auto'] as const).find((entry) => entry === value.toLowerCase());
        if (!mode) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        display.mode.value = mode;
        return { outcome: DONE };
      }
      case 'setVaultLayout': {
        const layout = value.toLowerCase();
        if (layout !== 'list' && layout !== 'grid') return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        personal.set({ isVaultGrid: layout === 'grid' });
        return { outcome: DONE };
      }
      case 'setFontStyle': {
        const style = value.toLowerCase();
        if (!isPaveFontStyle(style)) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        font.style.value = style;
        return { outcome: DONE };
      }
      case 'setLanguage': {
        const chosen = LANGUAGES.find((entry) => entry === value.toLowerCase());
        if (!chosen) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        await language.select(chosen);
        return { outcome: language.problem.value ? failed(AYLA_ACTION_UNAVAILABLE) : DONE };
      }
      case 'setVoiceText':
        if (isOn === null) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        voiceText.set(isOn);
        return { outcome: DONE };
      case 'setAnimations':
        if (isOn === null) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        personal.set({ reduceMotion: !isOn });
        return { outcome: DONE };
      case 'setMemory':
        if (isOn === null) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        return changed(await memory.setEnabled(isOn));
      case 'forgetAll': return changed(await memory.forgetAll());
      case 'createFolder': {
        const existing = folderNamed(value);
        const made = existing ?? (await vault.createFolder(value, vault.defaultFolderColor.value, 'folder'));
        if (!made) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        return { outcome: existing ? { ok: true, said: AYLA_ACTION_FOLDER_EXISTS(existing.name) } : DONE, opens: folderPage(made.id, conversationId) };
      }
      case 'moveToFolder': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        const folder = folderNamed(value);
        if (!folder) return { outcome: failed(AYLA_ACTION_NO_FOLDER(value)) };
        if (!item.folderIds.includes(folder.id) && !(await vault.toggleFolder(item, folder.id))) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        return { outcome: DONE, opens: folderPage(folder.id, conversationId) };
      }
      case 'archiveEvidence': {
        const item = itemNamed(target);
        return item ? saved(await vault.setArchived(item, true)) : { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
      }
      case 'restoreEvidence': {
        const item = itemNamed(target, vault.state.value.archived);
        return item ? saved(await vault.setArchived(item, false)) : { outcome: failed(AYLA_ACTION_NOT_ARCHIVED(target ?? '')) };
      }
      case 'allowAyla': {
        if (isOn === null) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        try {
          await vault.setAylaAllowed(item.id, isOn);
          await vault.load();
          return { outcome: DONE };
        } catch {
          return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        }
      }
      case 'requestVerification': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        verifyItemId.value = item.id;
        return { outcome: { ok: true, said: AYLA_ACTION_VERIFY_OPENED } };
      }
      case 'addSkill': {
        const item = itemNamed(target);
        if (!item) return { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
        if (item.skills.some((skill) => skill.toLocaleLowerCase('nl') === value.toLocaleLowerCase('nl'))) {
          return { outcome: { ok: true, said: AYLA_ACTION_SKILL_THERE(value) } };
        }
        try {
          await vault.addSkills(item.id, [value]);
          await vault.load();
          return { outcome: DONE };
        } catch {
          return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        }
      }
      case 'deleteEvidence': {
        const item = itemNamed(target);
        return item ? saved(await vault.remove(item)) : { outcome: failed(AYLA_ACTION_NO_ITEM(target ?? '')) };
      }
      case 'openPlan': {
        const plan = planNamed(target, conversationId);
        return plan ? open('/plan', withChat('/plan', { plan: plan.id }, conversationId)) : { outcome: failed(AYLA_ACTION_NO_PLAN(target)) };
      }
      case 'workOnPlan': {
        const plan = planNamed(target, conversationId);
        if (!plan) return { outcome: failed(AYLA_ACTION_NO_PLAN(target)) };
        if (!conversationId) return { outcome: failed(AYLA_ACTION_NO_CURRENT_CHAT) };
        return saved(await plans.addChatToPlan(plan.id, conversationId));
      }
      case 'addPlanStep': {
        const plan = planNamed(target, conversationId);
        if (!plan) return { outcome: failed(AYLA_ACTION_NO_PLAN(target)) };
        if (plan.steps.some((step) => isSamePlanName(step.title, value))) return { outcome: failed(AYLA_ACTION_STEP_EXISTS(value)) };
        return saved(await plans.addPlanSteps(plan.id, [{ title: value.slice(0, PLAN_NAME_MAX), summary: '', kind: 'general' }]));
      }
      case 'markPlanStep': {
        const status = PLAN_STEP_STATUSES.find((entry) => entry === value.toLowerCase());
        if (!status) return { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
        const found = stepNamed(target, conversationId);
        return found ? saved(await plans.setStatus(found.plan.id, found.step.id, status)) : { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
      }
      case 'renamePlanStep':
      case 'describePlanStep': {
        const found = stepNamed(target, conversationId);
        if (!found) return { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
        const { id, title, summary, kind } = found.step;
        const next = action.do === 'renamePlanStep' ? { id, title: value.slice(0, PLAN_NAME_MAX), summary, kind } : { id, title, summary: value, kind };
        return saved(await plans.editStep(found.plan.id, next));
      }
      case 'removePlanStep': {
        const found = stepNamed(target, conversationId);
        return found ? saved(await plans.deleteStep(found.plan.id, found.step.id)) : { outcome: failed(AYLA_ACTION_NO_STEP(target ?? '')) };
      }
      case 'deletePlan': {
        const plan = planNamed(target, conversationId);
        return plan ? saved(await plans.remove(plan.id)) : { outcome: failed(AYLA_ACTION_NO_PLAN(target)) };
      }
      case 'linkPlanToProject': {
        const plan = planNamed(target, conversationId);
        if (!plan) return { outcome: failed(AYLA_ACTION_NO_PLAN(target)) };
        const isNone = ['none', 'geen', 'geen project'].includes(value.toLowerCase());
        const project = isNone ? null : bestNamed(value, projects.state.value.projects);
        if (!isNone && !project) return { outcome: failed(AYLA_ACTION_NO_PROJECT(value)) };
        if (!(await plans.setProject(plan.id, project?.id ?? null))) return { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
        // Its chats so far go along (iOS), so the project shows everything of the plan; taken out, they stay.
        if (project) for (const entry of plan.conversations) await projects.moveChat(entry.id, project.id);
        return { outcome: DONE };
      }
      case 'addToCalendar':
        // The card with the file is under her answer; nothing is written to a calendar from here.
        return { outcome: parseCalendarMoment(value) ? DONE : failed(AYLA_ACTION_BAD_DATE) };
      case 'signOut':
        await wait(900);
        await auth.signOut();
        return { outcome: DONE };
      default:
        return { outcome: failed(AYLA_ACTION_NOT_ON_WEB) };
    }
  }

  /** Carries the actions out in order and shows each as a step; null when another run took over. */
  async function run(actions: AylaAppAction[], conversationId: string | null): Promise<AylaActionRun | null> {
    runToken += 1;
    const token = runToken;
    shown.value = {
      conversationId,
      steps: actions.map((action, index) => ({ id: index, title: aylaActionTitle(action), state: 'waiting' })),
    };
    const setState = (index: number, state: AylaActionStep['state']) => {
      if (shown.value.steps[index]) shown.value.steps[index]!.state = state;
    };
    await ready(conversationId);
    const done: AylaActionRun = { results: [], said: [], opens: null, attachments: [] };
    for (const [index, action] of actions.entries()) {
      if (index > 0) await wait(STEP_PAUSE_MS);
      if (token !== runToken) return null;
      setState(index, 'running');
      let result: Awaited<ReturnType<typeof perform>>;
      try {
        result = await perform(action, conversationId);
      } catch {
        result = { outcome: failed(AYLA_ACTION_UNAVAILABLE) };
      }
      if (token !== runToken) return null;
      setState(index, result.outcome.ok ? 'done' : 'failed');
      if (result.outcome.said) done.said.push(result.outcome.said);
      if (result.opens) done.opens = result.opens;
      if (result.attachments) done.attachments.push(...result.attachments);
      done.results.push({ do: action.do, ok: result.outcome.ok, ...(result.outcome.said ? { said: result.outcome.said.slice(0, 300) } : {}) });
    }
    return done;
  }

  /** What is missing for the actions that wait for Ja, so she only says it is done when it can be done. */
  async function missingFor(actions: AylaAppAction[], conversationId: string | null): Promise<string | null> {
    await ready(conversationId);
    for (const action of actions) {
      if ((action.do === 'deleteEvidence' || action.do === 'allowAyla') && !itemNamed(action.target)) return AYLA_ACTION_NO_ITEM(action.target ?? '');
      if (action.do === 'deletePlan' && !planNamed(action.target, conversationId)) return AYLA_ACTION_NO_PLAN(action.target);
      if (action.do === 'removePlanStep' && !stepNamed(action.target, conversationId)) return AYLA_ACTION_NO_STEP(action.target ?? '');
      if (action.do === 'deleteChat' && !chats.state.value.conversations.some((entry) => entry.id === conversationId)) return AYLA_ACTION_NO_CURRENT_CHAT;
      if (['addProjectSource', 'attachToEvidence', 'readEvidence'].includes(action.do) && !itemNamed(action.target)) return AYLA_ACTION_NO_ITEM(action.target ?? '');
      if (action.do === 'addProjectSource' && !projectMeant(action.value, conversationId)) {
        return action.value ? AYLA_ACTION_NO_PROJECT(action.value) : AYLA_ACTION_NO_PROJECT_HERE;
      }
      if (action.do === 'attachToEvidence' && !chatFileNamed(await chatFilesOf(conversationId), action.value ?? '')) return AYLA_ACTION_NO_CHAT_FILE;
      if (action.do === 'readEvidence' && !itemNamed(action.target)!.files.some((file) => file.role !== 'logo')) return AYLA_ACTION_NO_FILES(action.target ?? '');
      if (action.do === 'answerInvitation') {
        if (!fair.invitations.value.length) await fair.load();
        if (!invitationNamed(action.target)) return AYLA_ACTION_NO_INVITATION(action.target ?? '');
      }
    }
    return null;
  }

  /** How the app is set right now, for Ayla: settings, the open chat and the names of plans and projects. */
  function appState(conversationId: string | null): AylaAppState {
    const look = personal.state.value;
    const chat = conversationId ? chats.state.value.conversations.find((entry) => entry.id === conversationId) : undefined;
    const planLines = activePlans()
      .slice(0, 8)
      .map((plan) => {
        const current = currentStep(plan);
        return `${plan.name} (${doneCount(plan)} van ${totalCount(plan)} stappen${current ? `, nu: ${current.title}` : ''})`.slice(0, 200);
      });
    return {
      theme: look.theme,
      textSize: look.textSize === 'normal' ? 'standard' : look.textSize,
      displayMode: display.mode.value,
      vaultLayout: look.isVaultGrid ? 'grid' : 'list',
      voiceText: voiceText.showsVoiceText.value,
      animations: !look.reduceMotion,
      ...(memory.state.value.status === 'ready' ? { memory: memory.state.value.isEnabled } : {}),
      font: font.style.value,
      ...(chat ? { chatTitle: chat.title.slice(0, 80), chatPinned: Boolean(chat.pinnedAt) } : {}),
      ...(plans.state.value.status === 'ready' ? { plans: planLines } : {}),
      ...(projects.state.value.projects.length ? { projects: projects.state.value.projects.slice(0, 12).map((project) => project.name.slice(0, 80)) } : {}),
      ...(readFiles.value[conversationId ?? '']?.length ? { readFiles: readFiles.value[conversationId ?? '']!.slice(0, 8).map((title) => title.slice(0, 120)) } : {}),
      ...(invitationLines().length ? { invitations: invitationLines() } : {}),
      ...(applications.state.value.drafts.length ? { applications: applicationLines() } : {}),
    };
  }

  /** The invitations as one line each for Ayla: who, for what, when, and whether you answered (iOS invitationLines). */
  function invitationLines() {
    return fair.invitations.value.slice(0, 6).map((invitation) => {
      const moment = invitation.invitedFor ? `, ${calendarMomentText(talkMoment(invitation.invitedFor))}` : '';
      const answer = invitation.answer === 'accepted' ? 'je komt' : invitation.answer === 'declined' ? 'je kunt niet' : 'wacht op je antwoord';
      return `${invitation.employerName}: ${invitation.vacancyTitle}${moment}, ${answer}`.slice(0, 200);
    });
  }

  /** The applications as one line each: the job, the company, the status and a deadline (iOS applicationLines). */
  function applicationLines() {
    return applications.state.value.drafts.slice(0, 10).map((draft) => {
      const tracking = applyTracking(draft);
      const deadline = tracking.deadline === undefined ? '' : `, deadline ${fromSwiftDate(tracking.deadline).toISOString().slice(0, 10)}`;
      return `${draft.vacancy.title} bij ${draft.vacancy.company}, ${tracking.status}${deadline}`.slice(0, 200);
    });
  }

  return {
    shown, stepsFor, clearSteps, verifyItemId, editRequest, profileRequest, mailRequest, calendarFor, loadAppState, run, missingFor, appState,
  };
}
