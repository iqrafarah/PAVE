import type {
  ProfileShare, ShareDays, ShareDraft, ShareSelection, ShareState, ShareTemplate, ShareTimelineDay, ShareTimelineEntry,
} from '~/types/share';
import type { VaultFile, VaultItem, VaultItemCategory } from '~/types/vault';
import type { PaveAssetIconName } from '~/utils/icons/paveAssetIcons';

// The rules of sharing, the same as on iOS (PAVECore/Sharing: ProfileShare, SavedProfile, ShareTimeline, ShareAdvice).

export const SHARE_TEMPLATES: ShareTemplate[] = ['employer', 'education', 'municipality', 'fair'];
export const SHARE_DAYS: ShareDays[] = [1, 7, 14, 30, 90];
/** How much longer "Verleng" can make a share. */
export const SHARE_EXTEND_DAYS: ShareDays[] = [1, 7, 14, 30];
export const SHARE_SUMMARY_LIMIT = 400;
export const SHARE_REPORT_DAYS = 30;
const DAY_MS = 86_400_000;

export const SHARE_TEMPLATE_ICONS: Record<ShareTemplate, PaveAssetIconName> = {
  employer: 'IconBriefcaseSolid',
  education: 'IconAcademicCapSolid',
  municipality: 'IconBuildingOfficeSolid',
  fair: 'IconUserGroupSolid',
};

/** The kinds of evidence each recipient needs; the rest is off at the start and marked as "niet nodig". */
const TEMPLATE_CATEGORIES: Record<ShareTemplate, VaultItemCategory[]> = {
  employer: ['workExperience', 'internships', 'projects', 'certificates', 'badges', 'diplomas'],
  education: ['diplomas', 'certificates', 'badges', 'projects', 'internships'],
  municipality: ['diplomas', 'certificates', 'workExperience'],
  fair: ['workExperience', 'internships', 'projects', 'certificates', 'diplomas'],
};

const TEMPLATE_DAYS: Record<ShareTemplate, ShareDays> = { fair: 7, employer: 14, education: 30, municipality: 30 };

export function shareTemplateNeeds(template: ShareTemplate, category: VaultItemCategory) {
  return TEMPLATE_CATEGORIES[template].includes(category);
}

export function shareTemplateDays(template: ShareTemplate): ShareDays {
  return TEMPLATE_DAYS[template];
}

export function isShareTemplate(value: unknown): value is ShareTemplate {
  return SHARE_TEMPLATES.includes(value as ShareTemplate);
}

export function isShareDays(value: unknown): value is ShareDays {
  return SHARE_DAYS.includes(value as ShareDays);
}

/** The same order of checks as share-view: taken back, then ended, then paused. */
export function shareState(share: Pick<ProfileShare, 'revokedAt' | 'expiresAt' | 'pausedAt'>, now = Date.now()): ShareState {
  if (share.revokedAt) return 'revoked';
  if (new Date(share.expiresAt).getTime() <= now) return 'expired';
  if (share.pausedAt) return 'paused';
  return 'active';
}

/** Still something to manage: on or paused. */
export function isShareLive(share: ProfileShare, now = Date.now()) {
  const state = shareState(share, now);
  return state === 'active' || state === 'paused';
}

/** "Sanne de Vries (Kade Consultancy)"; a company shared with as itself once ("Kade Logistiek"). */
export function shareRecipient(share: Pick<ProfileShare, 'recipientName' | 'recipientOrganisation'>) {
  const organisation = share.recipientOrganisation?.trim();
  return organisation && organisation !== share.recipientName.trim() ? `${share.recipientName} (${organisation})` : share.recipientName;
}

export function shareEnd(days: number, from = Date.now()) {
  return new Date(from + days * DAY_MS);
}

export type ShareDraftProblem = 'noRecipient' | 'noTitle' | 'nothingChosen';

/** What keeps a draft from being shared, checked as the database does. */
export function shareDraftProblem(draft: ShareDraft): ShareDraftProblem | null {
  if (!draft.recipientName.trim()) return 'noRecipient';
  if (!draft.title.trim()) return 'noTitle';
  if (!draft.itemIds.length && !draft.content.cv && !draft.content.letter) return 'nothingChosen';
  return null;
}

export type ShareSelectionProblem = 'noName' | 'nothingChosen';

export function shareSelectionProblem(selection: ShareSelection): ShareSelectionProblem | null {
  if (!selection.name.trim()) return 'noName';
  if (!selection.itemIds.length) return 'nothingChosen';
  return null;
}

/** What can be shared at all: not rejected (the archive is not in `vault.items`). */
export function shareableItems(items: VaultItem[]) {
  return items.filter((item) => item.status !== 'rejected');
}

/** The documents of a piece of evidence; never its cover or logo image. */
export function shareDocuments(item: VaultItem, hidden: string[] = []): VaultFile[] {
  return item.files.filter((file) => file.role === 'document' && !hidden.includes(file.id));
}

export function hasShareDocument(item: VaultItem) {
  return item.files.some((file) => file.role === 'document');
}

/** Every piece with a document takes its files along, unless you turn it off. */
export function defaultShareFileIds(items: VaultItem[]) {
  return shareableItems(items).filter(hasShareDocument).map((item) => item.id);
}

/** The files of a selection: what it says, or the default when it never chose. */
export function selectionFileIds(selection: ShareSelection, items: VaultItem[]) {
  return selection.fileIds.length ? selection.fileIds : defaultShareFileIds(items);
}

/** Hidden files that still mean something: of evidence that is shared with its files. */
export function meaningfulHiddenFiles(hidden: string[], items: VaultItem[], withFiles: string[]) {
  return items
    .filter((item) => withFiles.includes(item.id))
    .flatMap((item) => shareDocuments(item))
    .map((file) => file.id)
    .filter((id) => hidden.includes(id));
}

/** A first selection for a kind of recipient, from what that recipient usually needs. */
export function starterSelection(template: ShareTemplate, items: VaultItem[], name: string): ShareSelection {
  const chosen = shareableItems(items).filter((item) => shareTemplateNeeds(template, item.category));
  return {
    id: '', name, template, itemIds: chosen.map((item) => item.id), briefIds: [], headline: '', includesEmail: true,
    fileIds: defaultShareFileIds(chosen), hiddenFileIds: [], summary: '', days: null,
  };
}

/** The newest diploma, for the line under your name ("Student …"), as on the iPhone. */
export function newestDiploma(items: VaultItem[]) {
  const day = (item: VaultItem) => item.endDate ?? item.issuedOn ?? item.startDate ?? '';
  return items.filter((item) => item.category === 'diplomas').sort((a, b) => day(b).localeCompare(day(a)))[0] ?? null;
}

function timelineEntry(share: ProfileShare, look: ProfileShare['looks'][number]): ShareTimelineEntry {
  const said = [look.viewerName, look.viewerOrganisation].map((part) => part?.trim()).filter(Boolean);
  const name = look.viewerName?.trim();
  return {
    look,
    share,
    who: said.length ? said.join(', ') : shareRecipient(share),
    namedThemselves: Boolean(name) && name!.toLowerCase() !== share.recipientName.trim().toLowerCase(),
  };
}

/** "Wie keek er": every look of the last 30 days, newest first and grouped per day. */
export function shareTimeline(shares: ProfileShare[], now = Date.now()): ShareTimelineDay[] {
  const since = now - SHARE_REPORT_DAYS * DAY_MS;
  const entries = shares
    .flatMap((share) => share.looks.map((look) => timelineEntry(share, look)))
    .filter((entry) => new Date(entry.look.date).getTime() >= since)
    .sort((a, b) => b.look.date.localeCompare(a.look.date));
  const days: ShareTimelineDay[] = [];
  for (const entry of entries) {
    const start = new Date(entry.look.date);
    start.setHours(0, 0, 0, 0);
    const key = start.toISOString();
    const last = days[days.length - 1];
    if (last?.start === key) last.entries.push(entry);
    else days.push({ start: key, entries: [entry] });
  }
  return days;
}

/** Looks and downloads of the last 30 days. */
export function shareReport(shares: ProfileShare[], now = Date.now()) {
  const since = now - SHARE_REPORT_DAYS * DAY_MS;
  const looks = shares.flatMap((share) => share.looks).filter((look) => new Date(look.date).getTime() >= since);
  return {
    views: looks.filter((look) => look.action === 'view').length,
    downloads: looks.filter((look) => look.action === 'download').length,
  };
}

/** Shares that end within a day: worth pointing out, to extend. */
export function sharesEndingSoon(shares: ProfileShare[], now = Date.now()) {
  return shares.filter((share) => shareState(share, now) === 'active' && new Date(share.expiresAt).getTime() - now < DAY_MS);
}
