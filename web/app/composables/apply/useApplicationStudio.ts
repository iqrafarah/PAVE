import type {
  ApplyBlock,
  ApplyChoice,
  ApplyDocument,
  ApplyDraft,
  ApplyEntry,
  ApplyPrepStep,
  ApplyQuestion,
  ApplyRewrite,
  ApplyStatus,
  ApplyTemplate,
  ApplyVacancy,
  ApplyWriting,
  SwiftDate,
} from '~/types/apply';
import type { VaultItem } from '~/types/vault';
import type { ApplyPageMeasure } from '~/utils/apply/applyProposal';

// A CV and a letter for one vacancy (iOS ApplicationStudioModel): made from the vault first, then written along by
// Ayla and changed by hand. Once begun, every change is kept in the account at once. One application is open at a
// time; its state lives here so it stays while you move between the steps and the editor.

type Stage = 'gallery' | 'start';
type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

interface StudioState {
  draft: ApplyDraft | null;
  /** What the pages show: the draft, a moment behind while typing, so the field never waits for the page. */
  shown: ApplyDraft | null;
  /** Why each piece of evidence is on or off in the proposal. */
  choices: Record<string, ApplyChoice>;
  /** The entries are still as proposed; the user has not turned one round. */
  isProposal: boolean;
  isProposing: boolean;
  /** A new application starts in the gallery, then asks what goes in. */
  stage: Stage;
  /** Begun, so kept in the account. What is chosen before that is not kept. */
  isKept: boolean;
  save: SaveState;
  document: ApplyDocument;
  selection: ApplyBlock | null;
  /** Ayla is writing this block. */
  writing: ApplyBlock | null;
  isWritingLetter: boolean;
  writingEntries: string[];
  problem: string | null;
  /** What a block said before Ayla wrote it again, so it can go back once. */
  before: { block: ApplyBlock; text: string } | null;
  questions: ApplyQuestion[];
  isAsking: boolean;
  questionsProblem: string | null;
  /** How long the CV in the editor is now. */
  pages: number;
  /** What was said and done in this sitting, for the panel on the left; not kept. */
  messages: { id: string; fromUser: boolean; text: string }[];
}

const SHOW_DELAY_MS = 140;
const SAVE_DELAY_MS = 600;
const WRITE_TIMEOUT_MS = 45_000;
/** At most this many pieces of evidence go along to Ayla. */
const MAXIMUM_ITEMS = 20;
const ROOM_FOR_PROFILE = 'Ruimte voor je profiel. '.repeat(14);

let measure: ApplyPageMeasure | null = null;
let showing: ReturnType<typeof setTimeout> | null = null;
let saving: ReturnType<typeof setTimeout> | null = null;
let isWriting = false;
let writesAgain = false;

function emptyState(): StudioState {
  return {
    draft: null, shown: null, choices: {}, isProposal: false, isProposing: false, stage: 'gallery', isKept: false, save: 'idle',
    document: 'cv', selection: null, writing: null, isWritingLetter: false, writingEntries: [], problem: null, before: null,
    questions: [], isAsking: false, questionsProblem: null, pages: 1, messages: [],
  };
}

export function useApplicationStudio() {
  const supabase = useUntypedSupabase();
  const supabaseConfig = useRuntimeConfig().public.supabase;
  const vault = useVault();
  const account = useAccount();
  const applications = useApplications();
  const state = useState<StudioState>('apply-studio', emptyState);

  const items = computed<VaultItem[]>(() => vault.state.value.items);
  const draft = computed(() => state.value.draft);
  const tracking = computed(() => (state.value.draft ? applyTracking(state.value.draft) : null));
  const verified = computed(() => (state.value.shown ? applyVerifiedEntries(state.value.shown, items.value) : new Set<string>()));
  const requirements = computed(() => (state.value.draft ? applyRequirements(state.value.draft, items.value) : []));
  const openRequirements = computed(() => requirements.value.filter((requirement) => !requirement.isCovered));
  const openQuestions = computed(() => state.value.questions.filter((question) => question.state.kind === 'open').length);
  const hasLetter = computed(() => state.value.draft?.letter.paragraphs.some((paragraph) => paragraph.text.trim()) ?? false);

  /**
   * Only evidence Ayla may look at goes to her, and of that only what is on the CV: what the user left out, she does
   * not write about either.
   */
  const itemsForAyla = computed(() => {
    const current = state.value.draft;
    if (!current) return [];
    const hidden = new Set(
      current.cv.sections.flatMap((section) => section.entries.filter((entry) => !entry.isVisible || !section.isVisible).map((entry) => entry.sourceItemID)),
    );
    return items.value.filter((item) => item.aylaAllowedAt !== null && item.archivedAt === null && !hidden.has(item.id));
  });

  /** The pieces of evidence on the CV now. */
  const shownSourceIds = computed(() => {
    const current = state.value.draft;
    if (!current) return new Set<string>();
    return new Set(current.cv.sections.filter((section) => section.isVisible).flatMap((section) => section.entries.filter((entry) => entry.isVisible && entry.sourceItemID).map((entry) => entry.sourceItemID as string)));
  });
  const shownSources = computed(() => shownSourceIds.value.size);
  /** Of the evidence on the CV, how much Ayla may look at. */
  const shownForAyla = computed(() => itemsForAyla.value.filter((item) => shownSourceIds.value.has(item.id)).length);

  function item(id: string | undefined) {
    return id ? (items.value.find((candidate) => candidate.id === id) ?? null) : null;
  }

  function entry(id: string): ApplyEntry | null {
    for (const section of state.value.draft?.cv.sections ?? []) {
      const found = section.entries.find((candidate) => candidate.id === id);
      if (found) return found;
    }
    return null;
  }

  // MARK: Opening

  function person() {
    const { legalName, fullName, preferredName, email } = account.state.value;
    return { name: legalName || preferredName || fullName || '', email: email ?? '' };
  }

  /** The vault and the account have to be there: without them the CV would stay empty. */
  async function prepare() {
    if (!account.state.value.isLoaded) await account.load();
    if (vault.state.value.status !== 'ready') await vault.load();
    return vault.state.value.status === 'ready';
  }

  function reset() {
    cancelTimers();
    state.value = emptyState();
  }

  /** A new application for this vacancy: the gallery first. Nothing is kept until it is begun. */
  async function start(vacancy: ApplyVacancy) {
    reset();
    if (!(await prepare())) {
      state.value.problem = APPLY_OPEN_FAILED;
      return false;
    }
    const first = buildApplyDraft(vacancy, items.value, person());
    state.value.draft = first;
    state.value.shown = cloneApplyDraft(first);
    return true;
  }

  /** An application that was made before. */
  async function open(kept: ApplyDraft) {
    if (state.value.isKept && state.value.draft?.vacancy.id === kept.vacancy.id) return true;
    reset();
    // The draft opens also when the vault cannot be read: the texts are in the draft itself.
    await prepare();
    state.value.draft = cloneApplyDraft(kept);
    state.value.shown = cloneApplyDraft(kept);
    state.value.isKept = true;
    return true;
  }

  function setMeasure(next: ApplyPageMeasure | null) {
    measure = next;
  }

  // MARK: Keeping

  function cancelTimers() {
    if (showing) clearTimeout(showing);
    if (saving) clearTimeout(saving);
    showing = null;
    saving = null;
  }

  /** One write at a time, so an older copy never lands after a newer one; what changed meanwhile is written next. */
  async function persist() {
    if (!state.value.draft || !state.value.isKept) return;
    if (isWriting) {
      writesAgain = true;
      return;
    }
    isWriting = true;
    state.value.save = 'saving';
    let ok = true;
    do {
      writesAgain = false;
      const current = state.value.draft;
      if (!current) break;
      ok = await applications.save(current);
    } while (writesAgain);
    isWriting = false;
    state.value.save = ok ? 'saved' : 'failed';
  }

  /** Shows and keeps what was typed, now: before a pdf, when a block is closed, when the screen goes away. */
  function settle() {
    const pending = saving !== null;
    cancelTimers();
    if (state.value.draft) state.value.shown = cloneApplyDraft(state.value.draft);
    if (pending) void persist();
  }

  /**
   * `typing`: a change per keystroke. The pages follow a moment later and the draft is written once the typing stops,
   * so the field stays quick; anything else shows and is kept at once.
   */
  function update(change: (draft: ApplyDraft) => void, typing = false) {
    const current = state.value.draft;
    if (!current) return;
    change(current);
    current.updatedAt = swiftNow();
    if (!typing) {
      cancelTimers();
      state.value.shown = cloneApplyDraft(current);
      void persist();
      return;
    }
    showing ??= setTimeout(() => {
      showing = null;
      if (state.value.draft) state.value.shown = cloneApplyDraft(state.value.draft);
    }, SHOW_DELAY_MS);
    if (saving) clearTimeout(saving);
    saving = setTimeout(() => {
      saving = null;
      void persist();
    }, SAVE_DELAY_MS);
  }

  /** While choosing, before the editor, nothing is kept yet: a draft only exists once you begin. */
  function replace(next: ApplyDraft) {
    if (state.value.isKept) {
      update((current) => Object.assign(current, next));
    } else {
      state.value.draft = next;
      state.value.shown = cloneApplyDraft(next);
    }
  }

  function updateEntry(id: string, change: (entry: ApplyEntry) => void, typing = false) {
    update(() => {
      const found = entry(id);
      if (found) change(found);
    }, typing);
  }

  // MARK: Design and what goes in

  /** The design with this template, to show in the gallery before it is chosen. */
  function preview(template: ApplyTemplate): ApplyDraft | null {
    const current = state.value.draft;
    if (!current) return null;
    return { ...current, template, palette: APPLY_TEMPLATE_PALETTE[template], showsPhoto: applyTemplateHasPhoto(template) };
  }

  /** A design from the gallery or the design panel: its own palette, and its photo when it is made for one. */
  async function choose(template: ApplyTemplate) {
    if (state.value.isKept) {
      update((current) => {
        current.template = template;
        current.palette = APPLY_TEMPLATE_PALETTE[template];
        current.showsPhoto = applyTemplateHasPhoto(template);
      });
      return;
    }
    const next = preview(template);
    if (!next) return;
    state.value.draft = cloneApplyDraft(next);
    state.value.shown = cloneApplyDraft(next);
    state.value.stage = 'start';
    // What fits on one page differs per design, so the proposal is made for the one that was chosen.
    await propose();
  }

  /** Before the profile is written the page is measured with room for one, or the CV would fit only until it is. */
  async function measureWithProfile(candidate: ApplyDraft) {
    if (!measure) return 1;
    if (candidate.cv.profile) return measure(candidate);
    const filled = cloneApplyDraft(candidate);
    filled.cv.profile = ROOM_FOR_PROFILE;
    return measure(filled);
  }

  /**
   * The proposal for this vacancy in the chosen design: what fits is on, what is old and unrelated is off, and the
   * least fitting is left out until the CV is one page.
   */
  async function propose() {
    const current = state.value.draft;
    if (!current || state.value.isProposing) return;
    state.value.isProposing = true;
    try {
      const all = cloneApplyDraft(current);
      applyVisibility(Object.fromEntries(all.cv.sections.flatMap((section) => section.entries.map((candidate) => [candidate.id, true]))), all);
      const proposal = await applyFitted(all, items.value, new Date(), measureWithProfile);
      state.value.choices = proposal.choices;
      state.value.isProposal = true;
      replace(proposal.draft);
    } finally {
      state.value.isProposing = false;
    }
  }

  /** Leaves out the least fitting of what is on now, until the CV is one page. False when it fitted already. */
  async function fitOnOnePage() {
    const current = state.value.draft;
    if (!current || state.value.isProposing) return false;
    state.value.isProposing = true;
    try {
      const off = await applyTrimmed(current, items.value, new Date(), measureWithProfile);
      if (!off.length) return false;
      const shorter = cloneApplyDraft(current);
      applyVisibility(Object.fromEntries(off.map((id) => [id, false])), shorter);
      for (const id of off) state.value.choices[id] = { isOn: false, reason: { kind: 'forOnePage' } };
      replace(shorter);
      return true;
    } finally {
      state.value.isProposing = false;
    }
  }

  function setVisible(entryId: string, isOn: boolean) {
    const current = state.value.draft;
    if (!current) return;
    state.value.isProposal = false;
    if (state.value.isKept) {
      updateEntry(entryId, (found) => (found.isVisible = isOn));
    } else {
      applyVisibility({ [entryId]: isOn }, current);
      state.value.shown = cloneApplyDraft(current);
    }
  }

  function setFocus(text: string) {
    const focus = text.slice(0, 200);
    const apply = (current: ApplyDraft) => {
      if (focus) current.focus = focus;
      else delete current.focus;
    };
    if (state.value.isKept) update(apply, true);
    else if (state.value.draft) apply(state.value.draft);
  }

  /**
   * Begins the application: from here it is kept. "Zelf invullen" leaves the texts to the user, with hints; the data
   * from the vault is in both. With Ayla, `fillWithAyla` writes the texts next.
   */
  async function begin(withAyla: boolean) {
    const chosen = state.value.draft;
    if (!chosen) return false;
    const fresh = buildApplyDraft(chosen.vacancy, items.value, { name: chosen.cv.name, email: chosen.cv.email }, { template: chosen.template, writesItself: !withAyla });
    fresh.palette = chosen.palette;
    fresh.showsPhoto = chosen.showsPhoto;
    if (chosen.focus) fresh.focus = chosen.focus;
    // What was chosen to go in stays chosen: the new draft has new entries for the same evidence.
    const chosenEntries = chosen.cv.sections.flatMap((section) => section.entries);
    const choices: Record<string, ApplyChoice> = {};
    for (const section of fresh.cv.sections) {
      for (const candidate of section.entries) {
        const old = chosenEntries.find((before) => before.sourceItemID === candidate.sourceItemID);
        if (!old) continue;
        candidate.isVisible = old.isVisible;
        const choice = state.value.choices[old.id];
        if (choice) choices[candidate.id] = choice;
      }
    }
    state.value.choices = choices;
    state.value.draft = fresh;
    state.value.shown = cloneApplyDraft(fresh);
    state.value.isKept = true;
    state.value.save = 'saving';
    const ok = await applications.save(fresh);
    state.value.save = ok ? 'saved' : 'failed';
    if (!ok) {
      state.value.isKept = false;
      state.value.problem = APPLY_SAVE_FAILED;
    }
    return ok;
  }

  /** The profile, what you did at each job and project, and the letter at once; then what only you can add. */
  async function fillWithAyla() {
    say(APPLY_SAID_FILLING);
    const results = await Promise.all([writeProfile(true, true), writeEntries(), writeLetter(true)]);
    if (results[0] === false || results[2] === false) state.value.problem = APPLY_AYLA_FILL_FAILED;
    else say(APPLY_SAID_FILLED);
    // Her texts are longer or shorter than what was measured: a proposal that was for one page stays one page.
    if (state.value.isProposal) await fitOnOnePage();
    if (results[0] !== false) await askQuestions();
  }

  // MARK: Keeping track

  function setTracking(change: (current: NonNullable<typeof tracking.value>) => NonNullable<typeof tracking.value>, typing = false) {
    update((current) => {
      current.tracking = change(applyTracking(current));
    }, typing);
  }

  function setStatus(status: ApplyStatus) {
    setTracking((current) => applySetStatus(current, status, swiftNow()));
  }

  function setDeadline(date: Date | null) {
    setTracking((current) => {
      const next = { ...current };
      if (date) next.deadline = toSwiftDate(date);
      else delete next.deadline;
      return next;
    });
  }

  function setNote(note: string) {
    setTracking((current) => ({ ...current, note: note.slice(0, 1000) }), true);
  }

  function readInvitation() {
    const invitation = tracking.value?.invitation;
    if (!invitation || invitation.isRead) return;
    setTracking((current) => ({ ...current, invitation: { ...current.invitation!, isRead: true } }));
  }

  function chooseSlot(slot: SwiftDate) {
    setTracking((current) => applyChooseSlot(current, slot, swiftNow()));
  }

  function setPrep(step: ApplyPrepStep, isDone: boolean) {
    setTracking((current) => {
      if (!current.invitation) return current;
      const done = current.invitation.done.filter((kept) => kept !== step);
      if (isDone) done.push(step);
      return { ...current, invitation: { ...current.invitation, done } };
    });
  }

  // MARK: Changing by hand

  function select(block: ApplyBlock | null) {
    if (applySameBlock(block, state.value.selection)) return;
    // What was typed in the block that closes shows and is kept at once.
    settle();
    state.value.selection = block;
  }

  function showDocument(document: ApplyDocument) {
    settle();
    state.value.selection = null;
    state.value.document = document;
  }

  function addParagraph() {
    const paragraph = { id: applyNewId(), text: '', sourceItemIDs: [] };
    update((current) => current.letter.paragraphs.splice(Math.max(0, current.letter.paragraphs.length - 1), 0, paragraph));
    state.value.selection = { kind: 'paragraph', id: paragraph.id };
  }

  function removeParagraph(id: string) {
    update((current) => (current.letter.paragraphs = current.letter.paragraphs.filter((paragraph) => paragraph.id !== id)));
    state.value.selection = null;
  }

  function moveSection(index: number, step: -1 | 1) {
    update((current) => {
      const sections = current.cv.sections;
      const target = index + step;
      if (target < 0 || target >= sections.length) return;
      [sections[index], sections[target]] = [sections[target]!, sections[index]!];
    });
  }

  // MARK: Ayla

  /** The text of a block Ayla can write again. */
  function textOf(block: ApplyBlock) {
    const current = state.value.draft;
    if (!current) return null;
    if (block.kind === 'profile') return current.cv.profile;
    if (block.kind === 'paragraph') return current.letter.paragraphs.find((paragraph) => paragraph.id === block.id)?.text ?? null;
    return null;
  }

  function setText(text: string, block: ApplyBlock) {
    update((current) => {
      if (block.kind === 'profile') current.cv.profile = text;
      if (block.kind === 'paragraph') {
        const paragraph = current.letter.paragraphs.find((candidate) => candidate.id === block.id);
        if (paragraph) paragraph.text = text;
      }
    });
  }

  /** Asks the `ayla-document` function; null when she could not answer, for whatever reason. */
  async function write(request: Record<string, unknown>, sent: VaultItem[]): Promise<ApplyWriting | null> {
    const current = state.value.draft;
    if (!current) return null;
    const cut = (text: string | undefined, max: number) => text?.trim().slice(0, max) || undefined;
    const skills = (links: { skill: string }[]) => links.map((link) => link.skill.trim().slice(0, 120)).filter(Boolean).slice(0, 8);
    const body = {
      tone: 'personal',
      ...request,
      vacancy: {
        title: current.vacancy.title.trim().slice(0, 200),
        company: current.vacancy.company.trim().slice(0, 200),
        city: cut(current.vacancy.city, 200),
        summary: cut(current.vacancy.summary, 600),
        matches: skills(current.vacancy.matches),
        skillGap: skills(current.vacancy.skillGap),
      },
      name: current.cv.name,
      items: sent.slice(0, MAXIMUM_ITEMS).map((sentItem) => ({
        id: sentItem.id,
        title: sentItem.title,
        category: sentItem.category,
        organisation: sentItem.organisationName ?? undefined,
        period: itemPeriod(sentItem) ?? undefined,
        description: sentItem.description?.slice(0, 600) ?? undefined,
        skills: sentItem.skills.slice(0, 10),
      })),
    };
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      if (!token) return null;
      const response = await fetch(`${supabaseConfig.url}/functions/v1/ayla-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: supabaseConfig.key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
      });
      if (!response.ok) {
        if (import.meta.dev) console.error(`ayla-document: ${response.status}`, await response.text().catch(() => ''));
        return null;
      }
      return (await response.json()) as ApplyWriting;
    } catch (error) {
      if (import.meta.dev) console.error('ayla-document: no answer', error);
      return null;
    }
  }

  /**
   * `withHeadline`: also the line under the name, when Ayla fills a new CV; later it is the user's. Returns false when
   * she could not write; `quiet` leaves saying so to the caller.
   */
  async function writeProfile(withHeadline = false, quiet = false) {
    const current = state.value.draft;
    if (!current || state.value.writing) return null;
    state.value.writing = { kind: 'profile' };
    const focus = current.focus?.trim().slice(0, 200) || undefined;
    const answer = await write({ kind: 'profile', focus }, itemsForAyla.value);
    state.value.writing = null;
    if (!answer?.profile) {
      if (!quiet) state.value.problem = APPLY_AYLA_FAILED;
      return false;
    }
    state.value.before = { block: { kind: 'profile' }, text: current.cv.profile };
    setText(answer.profile, { kind: 'profile' });
    if (withHeadline && answer.headline) update((kept) => (kept.cv.headline = answer.headline!));
    return true;
  }

  /**
   * The vault says what you did in its own words; a CV says it short and without a subject. Ayla rewrites each from
   * its own piece of evidence. When she cannot, what the vault says stays.
   */
  async function writeEntries() {
    const current = state.value.draft;
    if (!current || state.value.writingEntries.length) return;
    const entries = current.cv.sections
      .filter((section) => section.kind === 'experience' || section.kind === 'projects')
      .flatMap((section) => section.entries)
      .filter((candidate) => candidate.isVisible && candidate.description && candidate.sourceItemID);
    const sources = itemsForAyla.value.filter((source) => entries.some((candidate) => candidate.sourceItemID === source.id));
    if (!sources.length) return;
    const writingIds = entries.filter((candidate) => sources.some((source) => source.id === candidate.sourceItemID)).map((candidate) => candidate.id);
    state.value.writingEntries = writingIds;
    const answer = await write({ kind: 'entries' }, sources);
    state.value.writingEntries = [];
    const written = answer?.entries ?? [];
    if (!written.length) return;
    update((kept) => {
      for (const candidate of kept.cv.sections.flatMap((section) => section.entries)) {
        if (!writingIds.includes(candidate.id)) continue;
        const text = written.find((line) => line.sourceItemID === candidate.sourceItemID)?.text;
        if (text) candidate.description = text;
      }
    });
  }

  async function writeLetter(quiet = false) {
    const current = state.value.draft;
    if (!current || state.value.isWritingLetter) return null;
    state.value.isWritingLetter = true;
    const focus = current.focus?.trim().slice(0, 200) || undefined;
    const answer = await write({ kind: 'letter', focus }, itemsForAyla.value);
    state.value.isWritingLetter = false;
    if (!answer?.paragraphs?.length) {
      if (!quiet) state.value.problem = APPLY_AYLA_FAILED;
      return false;
    }
    update((kept) => {
      if (answer.salutation) kept.letter.salutation = answer.salutation;
      if (answer.closing) kept.letter.closing = answer.closing;
      kept.letter.paragraphs = answer.paragraphs!.map((paragraph) => ({ id: applyNewId(), text: paragraph.text, sourceItemIDs: paragraph.sourceItemIDs ?? [] }));
    });
    state.value.before = null;
    state.value.selection = null;
    return true;
  }

  async function rewrite(block: ApplyBlock, how: ApplyRewrite) {
    const original = textOf(block);
    if (!original || state.value.writing) return false;
    // The field may still hold what was just typed.
    settle();
    state.value.writing = block;
    const answer = await write({ kind: 'rewrite', text: original, rewrite: how }, itemsForAyla.value);
    state.value.writing = null;
    if (!answer?.text) {
      state.value.problem = APPLY_AYLA_FAILED;
      return false;
    }
    state.value.before = { block, text: original };
    setText(answer.text, block);
    return true;
  }

  function undoAyla() {
    const before = state.value.before;
    if (!before) return;
    setText(before.text, before.block);
    state.value.before = null;
  }

  // MARK: The Ayla field

  function say(text: string, fromUser = false) {
    state.value.messages.push({ id: applyNewId(), fromUser, text });
  }

  /**
   * What is typed in the Ayla field while a draft is open is about that draft. `ayla-document` knows a fixed set of
   * things to write, so the words are matched to those: one of the five ways to rewrite the chosen text, the profile,
   * the letter, her questions, or one page. Anything else is taken as what to stress ("focus"), which she then uses to
   * write the profile or the letter again. Returns what the screen should show next, if anything.
   */
  async function ask(text: string): Promise<'questions' | null> {
    const asked = text.trim();
    const current = state.value.draft;
    if (!asked || !current || !state.value.isKept) return null;
    say(asked, true);
    const words = asked.toLowerCase();
    const selected = state.value.selection;
    const rewriteHow = APPLY_REWRITE_WORDS.find(([pattern]) => pattern.test(words))?.[1];
    const block = selected && textOf(selected)?.trim() ? selected : state.value.document === 'cv' && current.cv.profile.trim() ? ({ kind: 'profile' } as const) : null;
    if (/\bongedaan\b|\bterugzetten\b/.test(words) && state.value.before) {
      undoAyla();
      say(APPLY_SAID_UNDONE);
      return null;
    }
    if (rewriteHow && block) {
      if (await rewrite(block, rewriteHow)) say(applySaidRewritten(rewriteHow));
      return null;
    }
    if (/\b(vraag|vragen|doorvragen)\b/.test(words)) {
      await askQuestions();
      const count = openQuestions.value;
      say(state.value.questionsProblem ?? (count ? applyAylaAsks(count) : APPLY_NO_QUESTIONS));
      return count ? 'questions' : null;
    }
    if (/(^|[^\p{L}\d])(1|een|één) pagina\b|passend/u.test(words)) {
      say((await fitOnOnePage()) ? APPLY_SAID_FITTED : APPLY_SAID_FITS_ALREADY);
      return null;
    }
    const wantsLetter = /\b(brief|motivatie)/.test(words) || (state.value.document === 'letter' && !/\bprofiel\b/.test(words));
    // More than "schrijf de brief": her own words are what to stress.
    if (!/^(schrijf|maak|laat ayla)\b.{0,40}$/.test(words)) update((kept) => (kept.focus = asked.slice(0, 200)));
    if (wantsLetter) {
      showDocument('letter');
      if (await writeLetter()) say(current.focus ? applySaidLetter(current.focus) : APPLY_SAID_LETTER);
    } else {
      showDocument('cv');
      if (await writeProfile()) say(current.focus ? applySaidProfile(current.focus) : APPLY_SAID_PROFILE);
    }
    return null;
  }

  // MARK: Ayla asks on

  /** The visible work and projects that came from evidence Ayla may see. */
  function entriesAylaKnows() {
    const allowed = itemsForAyla.value;
    return (state.value.draft?.cv.sections ?? [])
      .filter((section) => (section.kind === 'experience' || section.kind === 'projects') && section.isVisible)
      .flatMap((section) => section.entries)
      .filter((candidate) => candidate.isVisible)
      .flatMap((candidate) => {
        const source = allowed.find((allowedItem) => allowedItem.id === candidate.sourceItemID);
        return source ? [{ entry: candidate, item: source }] : [];
      });
  }

  /** Asks Ayla where the CV misses something only the user can tell. */
  async function askQuestions() {
    if (state.value.isAsking) return;
    const known = entriesAylaKnows();
    if (!known.length) {
      state.value.questionsProblem = applyAylaUses(0);
      return;
    }
    state.value.isAsking = true;
    state.value.questionsProblem = null;
    const answer = await write({ kind: 'questions' }, known.map((pair) => pair.item));
    state.value.isAsking = false;
    if (!answer) {
      state.value.questionsProblem = APPLY_AYLA_FAILED;
      return;
    }
    state.value.questions = (answer.questions ?? []).flatMap((question) => {
      const pair = known.find((candidate) => candidate.item.id === question.sourceItemID);
      if (!pair) return [];
      return [{ id: applyNewId(), entryId: pair.entry.id, sourceItemID: question.sourceItemID, title: pair.entry.title, text: question.text, answer: '', state: { kind: 'open' as const }, isKeeping: false, isKept: false }];
    });
  }

  function question(id: string) {
    return state.value.questions.find((candidate) => candidate.id === id) ?? null;
  }

  function setAnswer(id: string, text: string) {
    const found = question(id);
    if (found) found.answer = text.slice(0, 400);
  }

  /** Works the answer into the entry it is about: Ayla writes that entry again with what was said. */
  async function answer(id: string) {
    const found = question(id);
    if (!found || found.state.kind !== 'open') return;
    const said = found.answer.trim();
    const about = entry(found.entryId);
    const source = itemsForAyla.value.find((candidate) => candidate.id === found.sourceItemID);
    if (!said || !about || !source) return;
    found.state = { kind: 'working' };
    const before = about.description;
    const written = await write({ kind: 'answer', text: before, question: found.text, answer: said }, [source]);
    const now = question(id);
    if (!written?.text) {
      if (now) now.state = { kind: 'open' };
      state.value.problem = APPLY_AYLA_FAILED;
      return;
    }
    updateEntry(found.entryId, (kept) => (kept.description = written.text!));
    if (now) now.state = { kind: 'done', before };
  }

  function skip(id: string) {
    const found = question(id);
    if (found) found.state = { kind: 'skipped' };
  }

  function undoAnswer(id: string) {
    const found = question(id);
    if (!found || found.state.kind !== 'done') return;
    const before = found.state.before;
    updateEntry(found.entryId, (kept) => (kept.description = before));
    found.state = { kind: 'open' };
  }

  /**
   * Adds what the user answered to the evidence in the vault too, in their own words. Only on their say-so: evidence
   * that was verified has to be verified again after it (the database sets that).
   */
  async function keepInVault(id: string) {
    const found = question(id);
    if (!found || found.isKept) return;
    const said = found.answer.trim();
    const source = item(found.sourceItemID);
    if (!said || !source) return;
    found.isKeeping = true;
    const description = [source.description ?? '', said].filter(Boolean).join(' ');
    const { error } = await supabase.from('vault_items').update({ description }).eq('id', source.id);
    if (!error) await vault.load();
    const now = question(id);
    if (!now) return;
    now.isKeeping = false;
    if (error) {
      state.value.problem = APPLY_KEEP_FAILED;
      return;
    }
    now.isKept = true;
  }

  return {
    state, draft, tracking, items, verified, requirements, openRequirements, openQuestions, hasLetter, itemsForAyla, shownSources, shownForAyla,
    item, entry, start, open, reset, setMeasure, settle, update, updateEntry, preview, choose, propose, fitOnOnePage,
    setVisible, setFocus, begin, fillWithAyla, setStatus, setDeadline, setNote, readInvitation, chooseSlot, setPrep,
    select, showDocument, addParagraph, removeParagraph, moveSection, textOf, writeProfile, writeLetter, rewrite, undoAyla,
    askQuestions, setAnswer, answer, skip, undoAnswer, keepInVault, say, ask,
  };
}
