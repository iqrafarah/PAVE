import type {
  ApplyBlock,
  ApplyCv,
  ApplyDraft,
  ApplyEntry,
  ApplyLetter,
  ApplyOwnApplication,
  ApplyPalette,
  ApplyParagraph,
  ApplyPrepStep,
  ApplySection,
  ApplySectionKind,
  ApplyStatus,
  ApplyTemplate,
  ApplyTracking,
  ApplyVacancy,
  SwiftDate,
} from '~/types/apply';
import type { VaultItem, VaultItemCategory } from '~/types/vault';
import { APPLY_PALETTES, APPLY_SECTION_KINDS, APPLY_TEMPLATES, APPLY_TEMPLATE_PALETTE, applyTemplateHasPhoto } from './applyDesign';
import { APPLY_CLOSING, APPLY_OPEN_APPLICATION_TITLE, applyLetterLines, applySalutation } from './applyMessages';

// Reading and making a draft the way iOS does (ApplicationDraft, ApplicationBuilder, ApplicationVerification,
// OwnApplication), so both platforms keep the same JSON in `application_drafts.draft`.

/** Swift counts a `Date` from 1 January 2001; JavaScript from 1 January 1970. */
const SWIFT_EPOCH_SECONDS = 978_307_200;
const APPLY_STATUSES: ApplyStatus[] = ['concept', 'sent', 'interview', 'offer', 'rejected'];
/** At most this many skills on the CV, the ones the vacancy asks for first. */
const MAXIMUM_SKILLS = 12;
const OWN_SOURCE = 'own';

export function toSwiftDate(date: Date | number): SwiftDate {
  return (typeof date === 'number' ? date : date.getTime()) / 1000 - SWIFT_EPOCH_SECONDS;
}

export function fromSwiftDate(value: SwiftDate): Date {
  return new Date((value + SWIFT_EPOCH_SECONDS) * 1000);
}

export function swiftNow(): SwiftDate {
  return toSwiftDate(Date.now());
}

/** An id as iOS makes one (`UUID().uuidString`). */
export function applyNewId() {
  return crypto.randomUUID().toUpperCase();
}

export function applyTracking(draft: Pick<ApplyDraft, 'tracking'>): ApplyTracking {
  return draft.tracking ?? { status: 'concept', note: '', history: [], remindsMe: false };
}

export function applyMarksVerified(draft: Pick<ApplyDraft, 'showsVerified'>) {
  return draft.showsVerified ?? true;
}

export function applyIsOpenApplication(vacancy: ApplyVacancy) {
  return vacancy.source === OWN_SOURCE && vacancy.title === APPLY_OPEN_APPLICATION_TITLE;
}

/** The sections that show, in their order. */
export function applyVisibleSections(cv: ApplyCv) {
  return cv.sections.filter((section) => section.isVisible && section.entries.length > 0);
}

export function applySameBlock(a: ApplyBlock | null, b: ApplyBlock | null) {
  if (!a || !b || a.kind !== b.kind) return false;
  return 'id' in a && 'id' in b ? a.id === b.id : true;
}

export function applyBlockKey(block: ApplyBlock) {
  return 'id' in block ? `${block.kind}:${block.id}` : block.kind;
}

// MARK: Reading what the account keeps

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const optionalText = (value: unknown) => (typeof value === 'string' && value ? value : undefined);
const number = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const links = (value: unknown) =>
  (Array.isArray(value) ? value : []).filter(isObject).map((link) => ({ skill: text(link.skill), requirement: text(link.requirement) }));

function readVacancy(raw: unknown): ApplyVacancy | null {
  if (!isObject(raw) || !text(raw.id) || typeof raw.title !== 'string' || typeof raw.company !== 'string') return null;
  // Everything iOS keeps of the vacancy stays (salary, employment, a field a newer version adds).
  return { ...raw, id: text(raw.id), title: raw.title, company: raw.company, source: text(raw.source) || 'example', matches: links(raw.matches), skillGap: links(raw.skillGap) } as ApplyVacancy;
}

function readEntry(raw: unknown): ApplyEntry | null {
  if (!isObject(raw) || !text(raw.id)) return null;
  const entry: ApplyEntry = {
    id: text(raw.id),
    title: text(raw.title),
    organisation: text(raw.organisation),
    period: text(raw.period),
    description: text(raw.description),
    isVisible: raw.isVisible !== false,
  };
  const source = optionalText(raw.sourceItemID);
  if (source) entry.sourceItemID = source;
  return entry;
}

function readSections(raw: unknown): ApplySection[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).filter(isObject).flatMap((section) => {
    const kind = section.kind as ApplySectionKind;
    if (!APPLY_SECTION_KINDS.includes(kind) || seen.has(kind)) return [];
    seen.add(kind);
    const entries = (Array.isArray(section.entries) ? section.entries : []).map(readEntry).filter((entry): entry is ApplyEntry => entry !== null);
    return [{ kind, isVisible: section.isVisible !== false, entries }];
  });
}

function readTracking(raw: unknown): ApplyTracking | undefined {
  if (!isObject(raw)) return undefined;
  const status = APPLY_STATUSES.includes(raw.status as ApplyStatus) ? (raw.status as ApplyStatus) : 'concept';
  const tracking: ApplyTracking = {
    ...(raw as Partial<ApplyTracking>),
    status,
    note: text(raw.note),
    history: (Array.isArray(raw.history) ? raw.history : [])
      .filter(isObject)
      .flatMap((change) => {
        const date = number(change.date);
        return date === undefined ? [] : [{ status: APPLY_STATUSES.includes(change.status as ApplyStatus) ? (change.status as ApplyStatus) : 'concept', date }];
      }),
    remindsMe: raw.remindsMe === true,
  };
  if (number(raw.deadline) === undefined) delete tracking.deadline;
  if (number(raw.changedAt) === undefined) delete tracking.changedAt;
  const invitation = raw.invitation;
  if (isObject(invitation) && number(invitation.arrivesAt) !== undefined && Array.isArray(invitation.slots)) {
    tracking.invitation = {
      arrivesAt: invitation.arrivesAt as number,
      slots: invitation.slots.filter((slot): slot is number => typeof slot === 'number'),
      isRead: invitation.isRead === true,
      done: (Array.isArray(invitation.done) ? invitation.done : []).filter((step): step is ApplyPrepStep => typeof step === 'string'),
      ...(number(invitation.chosen) !== undefined ? { chosen: invitation.chosen as number } : {}),
    };
  } else {
    delete tracking.invitation;
  }
  return tracking;
}

/**
 * A draft as the account keeps it, checked. Null for one this version cannot read (written by a newer one): it is then
 * neither shown nor overwritten, as on iOS. Keys this version does not know are kept as they are.
 */
export function readApplyDraft(raw: unknown): ApplyDraft | null {
  if (!isObject(raw)) return null;
  const vacancy = readVacancy(raw.vacancy);
  const updatedAt = number(raw.updatedAt);
  if (!vacancy || updatedAt === undefined || !isObject(raw.cv) || !isObject(raw.letter)) return null;
  const cv = raw.cv;
  const letter = raw.letter;
  const draft: ApplyDraft = {
    ...(raw as Partial<ApplyDraft>),
    vacancy,
    template: APPLY_TEMPLATES.includes(raw.template as ApplyTemplate) ? (raw.template as ApplyTemplate) : 'sage',
    palette: APPLY_PALETTES.includes(raw.palette as ApplyPalette) ? (raw.palette as ApplyPalette) : 'pave',
    showsPhoto: raw.showsPhoto === true,
    cv: {
      name: text(cv.name),
      headline: text(cv.headline),
      email: text(cv.email),
      phone: text(cv.phone),
      city: text(cv.city),
      profile: text(cv.profile),
      sections: readSections(cv.sections),
      skills: (Array.isArray(cv.skills) ? cv.skills : []).filter((skill): skill is string => typeof skill === 'string'),
    },
    letter: {
      salutation: text(letter.salutation),
      paragraphs: (Array.isArray(letter.paragraphs) ? letter.paragraphs : []).filter(isObject).map((paragraph) => ({
        id: text(paragraph.id) || applyNewId(),
        text: text(paragraph.text),
        sourceItemIDs: (Array.isArray(paragraph.sourceItemIDs) ? paragraph.sourceItemIDs : []).filter((id): id is string => typeof id === 'string'),
      })),
      closing: text(letter.closing),
      signature: text(letter.signature),
    },
    updatedAt,
  };
  const tracking = readTracking(raw.tracking);
  if (tracking) draft.tracking = tracking;
  else delete draft.tracking;
  if (typeof raw.focus !== 'string' || !raw.focus) delete draft.focus;
  if (typeof raw.showsVerified !== 'boolean') delete draft.showsVerified;
  if (!Array.isArray(raw.practice)) delete draft.practice;
  return draft;
}

/** A copy that shares nothing with the original, so a change is never seen before it is meant to. */
export function cloneApplyDraft(draft: ApplyDraft): ApplyDraft {
  return JSON.parse(JSON.stringify(draft)) as ApplyDraft;
}

// MARK: The first version, from the vault

const START = '0000-01-01';

/** Current first, then the newest. */
function sortDay(item: VaultItem) {
  if (item.isCurrent) return '9999-12-31';
  return item.endDate ?? item.issuedOn ?? item.startDate ?? START;
}

/** The order of a CV: what is going on now first (the one that started last on top), then back in time. */
function byNewest(a: VaultItem, b: VaultItem) {
  const [dayA, dayB] = [sortDay(a), sortDay(b)];
  if (dayA !== dayB) return dayA > dayB ? -1 : 1;
  const [startA, startB] = [a.startDate ?? START, b.startDate ?? START];
  return startA === startB ? 0 : startA > startB ? -1 : 1;
}

/** "Pixelwerk, Eindhoven"; the place once when the name already says it ("Stedelijk College Eindhoven"). */
export function applyOrganisation(item: Pick<VaultItem, 'organisationName' | 'organisationLocation'>) {
  const name = item.organisationName ?? '';
  const place = item.organisationLocation ?? '';
  if (!name || !place || name.toLowerCase().includes(place.toLowerCase())) return name || place;
  return `${name}, ${place}`;
}

function entryFrom(item: VaultItem, describes: boolean): ApplyEntry {
  return {
    id: applyNewId(),
    title: item.title,
    organisation: applyOrganisation(item),
    period: itemPeriod(item) ?? '',
    description: describes ? (item.description ?? '') : '',
    isVisible: true,
    sourceItemID: item.id,
  };
}

/** The skills the vacancy names, lowercased: what the user has of them and what is still missing. */
export function applyWantedSkills(vacancy: ApplyVacancy) {
  return new Set([...vacancy.matches, ...vacancy.skillGap].map((link) => link.skill.toLowerCase()));
}

function countWanted(item: VaultItem, wanted: Set<string>) {
  return item.skills.filter((skill) => wanted.has(skill.toLowerCase())).length;
}

/** A plain letter with only what the vault says; Ayla makes it personal later. */
function plainLetter(vacancy: ApplyVacancy, items: VaultItem[], wanted: Set<string>, name: string): ApplyLetter {
  const isOpen = applyIsOpenApplication(vacancy);
  const lines = applyLetterLines(vacancy, isOpen);
  const paragraphs: ApplyParagraph[] = [{ id: applyNewId(), text: lines.opening, sourceItemIDs: [] }];
  const best = items
    .filter((item) => ['workExperience', 'internships', 'projects'].includes(item.category))
    .map((item, index) => ({ item, index, count: countWanted(item, wanted) }))
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .slice(0, 2);
  for (const { item } of best) {
    paragraphs.push({ id: applyNewId(), text: lines.about(item.title, item.organisationName, item.skills.slice(0, 3)), sourceItemIDs: [item.id] });
  }
  paragraphs.push({ id: applyNewId(), text: lines.ending, sourceItemIDs: [] });
  return { salutation: applySalutation(vacancy), paragraphs, closing: APPLY_CLOSING, signature: name };
}

/**
 * The first version of a CV and a letter, made here from the vault and the vacancy: no AI, and nothing that is not in
 * the vault. `writesItself`: the texts stay empty for the user to write, with hints in the editor.
 */
export function buildApplyDraft(
  vacancy: ApplyVacancy,
  items: VaultItem[],
  person: { name: string; email: string },
  options: { template?: ApplyTemplate; writesItself?: boolean } = {},
): ApplyDraft {
  const template = options.template ?? 'sage';
  const relevant = items.filter((item) => item.archivedAt === null && item.status !== 'rejected');
  const wanted = applyWantedSkills(vacancy);
  const entries = (categories: VaultItemCategory[], describes = true) =>
    relevant.filter((item) => categories.includes(item.category)).sort(byNewest).map((item) => entryFrom(item, describes));
  // A diploma or a certificate says what it is by its name, school and year; the story is for work and projects.
  const sections: ApplySection[] = [
    { kind: 'experience', isVisible: true, entries: entries(['workExperience', 'internships']) },
    { kind: 'education', isVisible: true, entries: entries(['diplomas'], false) },
    { kind: 'certificates', isVisible: true, entries: entries(['certificates', 'badges'], false) },
    { kind: 'projects', isVisible: true, entries: entries(['projects']) },
  ];
  const education = relevant.filter((item) => item.category === 'diplomas').sort((a, b) => (sortDay(a) > sortDay(b) ? -1 : 1))[0];
  const seen = new Set<string>();
  const allSkills = relevant.flatMap((item) => item.skills).filter((skill) => !seen.has(skill.toLowerCase()) && seen.add(skill.toLowerCase()));
  const skills = [...allSkills.filter((skill) => wanted.has(skill.toLowerCase())), ...allSkills.filter((skill) => !wanted.has(skill.toLowerCase()))].slice(0, MAXIMUM_SKILLS);
  const letter: ApplyLetter = options.writesItself
    ? { salutation: applySalutation(vacancy), paragraphs: [0, 1, 2].map(() => ({ id: applyNewId(), text: '', sourceItemIDs: [] })), closing: APPLY_CLOSING, signature: person.name }
    : plainLetter(vacancy, relevant, wanted, person.name);
  return {
    vacancy,
    template,
    palette: APPLY_TEMPLATE_PALETTE[template],
    showsPhoto: applyTemplateHasPhoto(template),
    cv: { name: person.name, headline: education ? `Student ${education.title}` : '', email: person.email, phone: '', city: '', profile: '', sections, skills },
    letter,
    updatedAt: swiftNow(),
  };
}

// MARK: Verified evidence on the CV

/**
 * The entries that may carry the tick of verified evidence: only while the piece of evidence is verified in the vault
 * and the entry still says what was verified (title, organisation, period). Worked out from the vault every time,
 * never kept in the draft.
 */
export function applyVerifiedEntries(draft: ApplyDraft, items: VaultItem[]): Set<string> {
  const verified = new Set<string>();
  for (const section of draft.cv.sections) {
    for (const entry of section.entries) {
      const item = items.find((candidate) => candidate.id === entry.sourceItemID);
      if (!item || item.status !== 'verified' || item.archivedAt !== null) continue;
      if (entry.title === item.title && entry.organisation === applyOrganisation(item) && entry.period === (itemPeriod(item) ?? '')) verified.add(entry.id);
    }
  }
  return verified;
}

/** A tick shows somewhere on the CV, so the page needs the line that says what it means. */
export function applyShowsTick(draft: ApplyDraft, verified: Set<string>) {
  return applyMarksVerified(draft) && applyVisibleSections(draft.cv).some((section) => section.entries.some((entry) => entry.isVisible && verified.has(entry.id)));
}

// MARK: Your own application

export type ApplyOwnProblem = 'noCompany' | 'badLink';

/** A link as typed, with https added when it was left off. */
function ownUrl(link: string) {
  const typed = link.trim();
  if (!typed || /\s/.test(typed)) return null;
  const full = typed.toLowerCase().startsWith('http') ? typed : `https://${typed}`;
  try {
    const url = new URL(full);
    // Kept as typed, as on iOS: `new URL` would add a slash at the end.
    return url.hostname.includes('.') ? full : null;
  } catch {
    return null;
  }
}

export function applyOwnProblem(own: ApplyOwnApplication): ApplyOwnProblem | null {
  if (!own.company.trim()) return 'noCompany';
  if (own.link.trim() && !ownUrl(own.link)) return 'badLink';
  return null;
}

export function applyOwnVacancy(own: ApplyOwnApplication): ApplyVacancy {
  const vacancy: ApplyVacancy = {
    id: `own-${crypto.randomUUID().toLowerCase()}`,
    title: own.title.trim() || APPLY_OPEN_APPLICATION_TITLE,
    company: own.company.trim(),
    source: OWN_SOURCE,
    matches: [],
    skillGap: [],
  };
  if (own.city.trim()) vacancy.city = own.city.trim();
  const url = ownUrl(own.link);
  if (url) vacancy.url = url;
  if (own.text.trim()) vacancy.summary = own.text.trim().slice(0, 2000);
  return vacancy;
}

/** A vacancy handed over by another screen (the vacancies page writes it to session storage), checked. */
export function readApplyVacancy(raw: unknown): ApplyVacancy | null {
  return readVacancy(raw);
}

const OPEN_VACANCY_WORDS = new Set([
  '', 'die vacature', 'deze vacature', 'de vacature', 'vacature', 'die', 'deze', 'dit', 'die baan', 'deze baan',
  'die sollicitatie', 'deze sollicitatie', 'de sollicitatie', 'sollicitatie',
]);

/** The company for a new application, from words PAVE does not know (iOS AylaApplicationTarget.company); null when they only point at "the open one". */
export function applyCompanyFromWords(words: string | undefined | null): string | null {
  const company = (words ?? '').trim();
  return OPEN_VACANCY_WORDS.has(company.toLowerCase()) || company.length < 2 ? null : company;
}
