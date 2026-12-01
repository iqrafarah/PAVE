import type { RouteLocationRaw } from 'vue-router';
import type { AylaActionResult, AylaAppAction, AylaAppState } from '~/types/ayla';
import type { AylaActionStep } from '~/utils/ayla/aylaActions';
import type { Plan, PlanStepStatus } from '~/types/plan';
import type { VaultItem } from '~/types/vault';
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
}

const DONE: Outcome = { ok: true };
const failed = (said: string): Outcome => ({ ok: false, said });
const STEP_PAUSE_MS = 700;
const TEXT_SIZES = ['small', 'normal', 'large'] as const;
const PLAN_STEP_STATUSES: PlanStepStatus[] = ['done', 'active', 'skipped', 'upcoming'];
const LANGUAGES: PaveLanguage[] = ['nl', 'en', 'pap'];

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

  const shown = useState<ActionSteps>('ayla-action-steps', () => ({ conversationId: null, steps: [] }));
  // The evidence whose verification form Ayla opened; the chat shows the form and clears this.
  const verifyItemId = useState<string | null>('ayla-action-verify-item', () => null);

  function clearSteps() {
    runToken += 1;
    shown.value = { conversationId: null, steps: [] };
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
    await Promise.all(loads);
  }

  const activePlans = () => plans.activePlans.value;
  const namedPlans = () => activePlans().map((plan) => ({ id: plan.id, name: plan.name, plan }));

  function planNamed(name: string | undefined, conversationId: string | null): Plan | null {
    if (!name) return plans.planOfConversation(conversationId) ?? (activePlans().length === 1 ? activePlans()[0]! : null);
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
    return bestNamed(title, items.map((item) => ({ id: item.id, name: item.title, item })))?.item ?? null;
  }

  function folderNamed(name: string | undefined) {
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

  async function findApplication(name: string | undefined) {
    const { data, error } = await supabase.from('application_drafts').select('id,draft').is('deleted_at', null);
    if (error || !data) return null;
    const drafts = (data as { id: string; draft: { vacancy?: { title?: string; company?: string } } | null }[])
      .filter((row) => row.draft)
      .map((row) => ({ id: row.id, name: `${row.draft?.vacancy?.title ?? ''} ${row.draft?.vacancy?.company ?? ''}`.trim() }));
    return bestNamed(name, drafts) ?? (drafts.length === 1 && !name ? drafts[0]! : null);
  }

  /** One action: what came of it, and the page it opens when the whole round is done. */
  async function perform(action: AylaAppAction, conversationId: string | null): Promise<{ outcome: Outcome; opens?: RouteLocationRaw }> {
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
        return path ? open(path) : { outcome: failed(AYLA_ACTION_UNKNOWN_VALUE) };
      }
      case 'openMemory': return open(MEMORY_PAGE_PATH);
      case 'openNotifications': return open(AYLA_NOTIFICATIONS_PATH);
      case 'openSavedVacancies': return open(AYLA_VACANCIES_PATH, withChat(AYLA_VACANCIES_PATH, { tab: 'bewaard' }, conversationId));
      case 'openApplications': return open(AYLA_VACANCIES_PATH, withChat(AYLA_VACANCIES_PATH, { tab: 'sollicitaties' }, conversationId));
      case 'showShares': return open(AYLA_PROFILE_PATH, withChat(AYLA_PROFILE_PATH, {}, conversationId));
      case 'openApplication': {
        const found = await findApplication(target);
        return found ? open(AYLA_APPLICATION_PATH(found.id)) : { outcome: failed(AYLA_ACTION_NO_APPLICATION(target ?? 'die vacature')) };
      }
      case 'openProject': {
        const project = bestNamed(target, projects.state.value.projects);
        return project ? open(`/project/${project.id}`) : { outcome: failed(AYLA_ACTION_NO_PROJECT(target ?? '')) };
      }
      case 'openFolder': {
        const folder = folderNamed(target);
        return folder ? { outcome: DONE, opens: folderPage(folder.id, conversationId) } : { outcome: failed(AYLA_ACTION_NO_FOLDER(target ?? '')) };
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
    const done: AylaActionRun = { results: [], said: [], opens: null };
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
    };
  }

  return { shown, stepsFor, clearSteps, verifyItemId, run, missingFor, appState };
}
