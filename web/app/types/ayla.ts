// The Ayla contract, matching shared/ayla/reply.schema.json. Block types the web does not know yet are skipped
// when a reply is read (see utils/aylaReply.ts), so the server can add cards without breaking the web.

export type AylaDevice = 'watch' | 'phone' | 'web';
export type AylaInput = 'voice' | 'text';

export type VaultCategory =
  | 'diplomas'
  | 'certificates'
  | 'badges'
  | 'projects'
  | 'workExperience'
  | 'internships'
  | 'skills'
  | 'feedback'
  | 'reflections';

export type AylaScreen =
  | 'home'
  | 'chat'
  | 'vault'
  | 'vaultItem'
  | 'addEvidence'
  | 'plans'
  | 'vacancies'
  | 'profile'
  | 'settings';

export type MemoryCategory =
  | 'education'
  | 'work'
  | 'goals'
  | 'skills'
  | 'values'
  | 'workStyle'
  | 'interests'
  | 'personal';

export interface AylaAttachment {
  name: string;
  text: string;
  // A small photo (base64 JPEG), so Ayla looks at a picture herself instead of asking what is on it.
  image?: string;
}

export interface AylaRequest {
  conversationId?: string;
  // Starts the new conversation inside this project.
  projectId?: string;
  // Starts the new conversation inside this plan, for this step of it (migration 20261125130000).
  planId?: string;
  planStepId?: string;
  text: string;
  device: AylaDevice;
  input: AylaInput;
  context?: AylaRequestContext;
  attachments?: AylaAttachment[];
  // How the app is set right now, so Ayla can say how something stands and skips what is already so.
  app?: AylaAppState;
  // What came of the actions of her previous answer; such a turn is hers and stores no message of the user.
  results?: AylaActionResult[];
}

/** Something Ayla does in the app with her answer (`ACTIONS` in the Ayla function). With `confirm`, only after Ja. */
export interface AylaAppAction {
  do: string;
  value?: string;
  target?: string;
  confirm?: true;
}

export interface AylaActionResult {
  do: string;
  ok: boolean;
  said?: string;
}

/** Settings and the open chat as the app has them; no vault content (AppState in the Ayla function). */
export interface AylaAppState {
  theme?: string;
  textSize?: string;
  displayMode?: string;
  vaultLayout?: string;
  voiceText?: boolean;
  animations?: boolean;
  memory?: boolean;
  chatTitle?: string;
  chatPinned?: boolean;
  seeing?: string;
  font?: string;
  plans?: string[];
  projects?: string[];
}

/** A vacancy as its card shows it, within the limits the server accepts (iOS AylaRequest.OpenVacancy). */
export interface OpenVacancy {
  title: string;
  company: string;
  city?: string;
  summary?: string;
  matches: string[];
  skillGap: string[];
}

/** What you asked for with a button on a vacancy. `compare` needs `compare`; the others need `vacancy`. */
export type VacancyTask = 'compare' | 'gaps' | 'prepare' | 'interview';

export interface AylaRequestContext {
  screen: AylaScreen;
  itemId?: string;
  itemIds?: string[];
  // The vacancy that is open, so "past deze bij mij?" is about that one.
  vacancy?: OpenVacancy;
  // Two or three vacancies picked to compare.
  compare?: OpenVacancy[];
  task?: VacancyTask;
}

export interface AylaChoice {
  id: string;
  label: string;
}

export interface RequirementLink {
  skill: string;
  requirement: string;
}

export interface VacancySalary {
  min: number;
  max: number;
  period: 'month' | 'year';
  currency: 'EUR';
  isEstimate: boolean;
}

export interface Vacancy {
  id: string;
  title: string;
  company: string;
  city?: string;
  employment?: 'fullTime' | 'partTime';
  salary?: VacancySalary;
  logoUrl?: string;
  url?: string;
  source: 'example' | 'adzuna' | 'jooble' | 'web';
  // A short piece of the vacancy text, as the source gives it: never the whole text.
  summary?: string;
  // The day the source last saw it (YYYY-MM-DD), when it says so.
  postedAt?: string;
  matches: RequirementLink[];
  skillGap: RequirementLink[];
}

export interface VaultSelectionBlock {
  type: 'vaultSelection';
  categories: { category: VaultCategory; count: number }[];
}

export interface VacanciesBlock {
  type: 'vacancies';
  items: Vacancy[];
  // What Ayla searched for, so the list can say so.
  search?: VacancySearch;
}

export interface VacancySearch {
  what: string;
  where: string;
  also?: string;
}

/** What Ayla is doing while she thinks, sent as `status` events (iOS AylaActivity); other kinds are ignored here. */
export type AylaStatus =
  | { kind: 'vacancySearch'; what: string; where?: string; also?: string }
  | { kind: 'vacancyMatch'; count: number; withVault?: boolean; chosen?: number };

export interface SkillSuggestionsBlock {
  type: 'skillSuggestions';
  itemId: string;
  skills: { name: string; reason: string }[];
}

export interface CvBlock {
  type: 'cv';
  profile: string;
  experience: { title: string; organisation: string; period: string; description?: string }[];
  skills: string[];
}

/** A study or course Ayla found on the web, with its own page. */
export interface AylaEducation {
  id: string;
  name: string;
  school: string;
  level?: 'mbo' | 'hbo' | 'wo' | 'cursus' | 'overig';
  city?: string;
  duration?: string;
  url: string;
  summary?: string;
}

export interface EducationsBlock {
  type: 'educations';
  items: AylaEducation[];
  search?: { what: string; where: string };
}

/** The pages a looked-up answer comes from. */
export interface SourcesBlock {
  type: 'sources';
  items: { title: string; url: string }[];
}

export type AylaBlock = VaultSelectionBlock | VacanciesBlock | SkillSuggestionsBlock | CvBlock | EducationsBlock | SourcesBlock;

export interface MemorySuggestion {
  text: string;
  category: MemoryCategory;
  replaces?: string;
}

export interface UsedMemory {
  text: string;
  category: MemoryCategory;
}

/** An item Ayla proposes for the vault from the chat, in the fields of vault_items; dates as YYYY-MM-DD or YYYY-MM. */
export interface AylaVaultItemProposal {
  category: string;
  title: string;
  organisationName?: string | null;
  organisationLocation?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  issuedOn?: string | null;
  isCurrent?: boolean | null;
  description?: string | null;
  skills?: string[] | null;
  // The names of the files sent in the chat that belong to this item.
  attachments?: string[] | null;
}

/** With createPlan: the plan the user asked for in the chat. The app saves it and puts the chat in it. */
export interface AylaNewPlan {
  name: string;
  goal: string;
  steps: { title: string; summary: string; kind: string }[];
}

/** One change Ayla proposes to the plan of the chat; nothing changes before the user applies it. */
export interface AylaPlanEditChange {
  op: 'add' | 'remove' | 'move';
  // The step removed or moved.
  stepId?: string;
  title: string;
  kind?: string;
  // The step it comes after; null at the start. Not for remove.
  afterStepId?: string | null;
  why: string;
}

export interface AylaPlanEdit {
  id: string;
  planId: string;
  changes: AylaPlanEditChange[];
}

export interface AylaReply {
  version: 1;
  id: string;
  conversationId: string;
  text: string;
  question?: { text: string; choices: AylaChoice[] };
  accessRequest?: { id: string; purpose: string; categories: VaultCategory[] };
  proposedAction?: {
    id: string;
    kind: 'addVaultItem' | 'updatePlan' | 'createPlan' | 'draftProfile' | 'requestValidation';
    summary: string;
    expiresAt: string;
    // With addVaultItem: what Ayla knows from the chat, to put in the vault once the user confirms.
    vaultItem?: AylaVaultItemProposal;
    // With updatePlan: the step Ayla changed; already saved on the server.
    planStep?: { planId: string; stepId: string; status: 'upcoming' | 'active' | 'done' | 'skipped' };
    newPlan?: AylaNewPlan;
  };
  planEdit?: AylaPlanEdit;
  blocks: AylaBlock[];
  navigation?: { screen: AylaScreen; itemId?: string };
  // What Ayla does in the app with this answer, in order.
  actions?: AylaAppAction[];
  // She is not done yet: the app tells her what came of these actions and she goes on.
  continues?: true;
  memories?: MemorySuggestion[];
  usedMemories?: UsedMemory[];
  usedData: VaultCategory[];
}

export type AylaRole = 'user' | 'ayla';

/** A message as the chat shows it. `attachmentNames` only lives on this device: files are never stored. */
export interface ChatMessage {
  id: string;
  role: AylaRole;
  text: string;
  reply: AylaReply | null;
  createdAt: string;
  isWriting: boolean;
  attachmentNames: string[];
  // Said by the app in this browser (a Ja to Ayla's question, what she then did): not stored with the chat.
  isLocal?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  pinnedAt: string | null;
  archivedAt: string | null;
  // When the chat was made; the time of "Verval" can run from it. Null on chats kept from before.
  createdAt: string | null;
  // Its own "Verval" (ayla_conversations.expiry_days): null follows the account, 0 never expires.
  expiryDays: number | null;
  startedOn: AylaDevice;
}

/** A folder for chats, with instructions Ayla follows in every chat inside it. */
export interface Project {
  id: string;
  name: string;
  instructions: string;
  // The folder icon and theme colour of the project; null shows the default folder in the brand colour.
  icon: string | null;
  color: string | null;
  updatedAt: string;
  pinnedAt: string | null;
}

export interface MemoryNote {
  id: string;
  text: string;
  /** The main category, the first of `categories`. */
  category: MemoryCategory;
  /** Every folder the note is in, at least one (a note can be in more than one, as on iOS). */
  categories: MemoryCategory[];
  source: 'ayla' | 'user';
  conversationId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The errors from the table in docs/ayla.md, plus the ones the browser itself runs into. */
export type AylaErrorCode =
  | 'invalid_request'
  | 'not_signed_in'
  | 'insufficient_aal'
  | 'conversation_not_found'
  | 'project_not_found'
  | 'unavailable'
  | 'offline';

/** One choice in the small "Meer opties" menu of a chat or a note. */
export interface RowMenuItem {
  id: string;
  label: string;
  isDanger?: boolean;
  // Opens a panel next to the menu (the `submenu` slot of the menu) instead of choosing something.
  hasSubmenu?: boolean;
}
