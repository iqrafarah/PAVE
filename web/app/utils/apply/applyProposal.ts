import type { ApplyChoice, ApplyDraft, ApplyRequirement, ApplyCoverageState } from '~/types/apply';
import type { VaultItem } from '~/types/vault';
import { applyWantedSkills, cloneApplyDraft } from './applyDraft';

// Which evidence goes on a CV for one vacancy, and why (iOS ApplicationProposal and ApplicationCoverage). Made here
// from what is known: the skills the vacancy asks for (from Ayla's match), how long ago something was, and how much
// fits on one page. The user sees every choice with its reason and can turn each one round.

/** Longer ago than this counts as old. */
const OLD_AFTER_MONTHS = 48;

/** How many pages a draft takes in its design. */
export type ApplyPageMeasure = (draft: ApplyDraft) => Promise<number>;

/** How long ago it ended or was received; nothing for what is still going or has no date. */
function monthsAgo(item: VaultItem, today: Date) {
  const day = item.endDate ?? item.issuedOn ?? item.startDate;
  if (item.isCurrent || !day) return 0;
  const [year, month] = day.split('-').map(Number);
  return Math.max(0, (today.getFullYear() - (year ?? 0)) * 12 + today.getMonth() + 1 - (month ?? 1));
}

/** What is on and off before looking at the length, per entry made from the vault. Typed entries are left alone. */
export function applyChoices(draft: ApplyDraft, items: VaultItem[], today: Date): Record<string, ApplyChoice> {
  const wanted = applyWantedSkills(draft.vacancy);
  const choices: Record<string, ApplyChoice> = {};
  for (const section of draft.cv.sections) {
    for (const entry of section.entries) {
      const item = items.find((candidate) => candidate.id === entry.sourceItemID);
      if (!item) continue;
      if (section.kind === 'education') {
        choices[entry.id] = { isOn: true, reason: { kind: 'education' } };
        continue;
      }
      const fitting = item.skills.filter((skill) => wanted.has(skill.toLowerCase()));
      if (fitting.length) choices[entry.id] = { isOn: true, reason: { kind: 'fits', skills: fitting.slice(0, 2) } };
      else if (item.isCurrent) choices[entry.id] = { isOn: true, reason: { kind: 'current' } };
      else if (monthsAgo(item, today) > OLD_AFTER_MONTHS) choices[entry.id] = { isOn: false, reason: { kind: 'oldAndUnrelated' } };
      else choices[entry.id] = { isOn: true, reason: { kind: 'recent' } };
    }
  }
  return choices;
}

/** Turns entries on or off; the ones not named stay as they are. */
export function applyVisibility(visible: Record<string, boolean>, draft: ApplyDraft) {
  for (const section of draft.cv.sections) {
    for (const entry of section.entries) {
      const isOn = visible[entry.id];
      if (isOn !== undefined) entry.isVisible = isOn;
    }
  }
}

/** The visible entries that may be left out, the least worth keeping first. */
function trimOrder(draft: ApplyDraft, items: VaultItem[], today: Date) {
  const wanted = applyWantedSkills(draft.vacancy);
  const scored: { id: string; score: number; isExperience: boolean }[] = [];
  for (const section of draft.cv.sections) {
    if (!section.isVisible || section.kind === 'education') continue;
    for (const entry of section.entries) {
      if (!entry.isVisible) continue;
      const item = items.find((candidate) => candidate.id === entry.sourceItemID);
      const fitting = item ? item.skills.filter((skill) => wanted.has(skill.toLowerCase())).length : 0;
      const years = item ? Math.floor(monthsAgo(item, today) / 12) : 0;
      const kind = section.kind === 'experience' ? 4 : section.kind === 'certificates' ? 2 : 1;
      const score = fitting * 12 + (item?.isCurrent ? 6 : 0) + Math.max(0, 5 - years) + kind + (item?.status === 'verified' ? 1 : 0);
      scored.push({ id: entry.id, score, isExperience: section.kind === 'experience' });
    }
  }
  const strongest = scored.filter((entry) => entry.isExperience).reduce<(typeof scored)[number] | null>((best, entry) => (!best || entry.score > best.score ? entry : best), null)?.id;
  return scored
    .map((entry, index) => ({ ...entry, index }))
    .filter((entry) => entry.id !== strongest)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((entry) => entry.id);
}

/**
 * The entries to leave out so the CV as it is now fits on one page: as few as possible, the least worth keeping first.
 * Diplomas and the strongest piece of experience always stay. Empty when it fits already.
 */
export async function applyTrimmed(draft: ApplyDraft, items: VaultItem[], today: Date, pages: ApplyPageMeasure): Promise<string[]> {
  if ((await pages(draft)) <= 1) return [];
  const order = trimOrder(draft, items, today);
  if (!order.length) return [];
  const without = (count: number) => {
    const shorter = cloneApplyDraft(draft);
    applyVisibility(Object.fromEntries(order.slice(0, count).map((id) => [id, false])), shorter);
    return shorter;
  };
  // Leaving out more never makes it longer, so the smallest number that fits is found by halving.
  let low = 1;
  let high = order.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((await pages(without(middle))) <= 1) high = middle;
    else low = middle + 1;
  }
  return order.slice(0, low);
}

/**
 * The proposal for one page: the choices above, and when the CV is still longer than a page the least fitting entries
 * are left out until it fits.
 */
export async function applyFitted(draft: ApplyDraft, items: VaultItem[], today: Date, pages: ApplyPageMeasure) {
  const choices = applyChoices(draft, items, today);
  const fitted = cloneApplyDraft(draft);
  const visible = () => Object.fromEntries(Object.entries(choices).map(([id, choice]) => [id, choice.isOn]));
  applyVisibility(visible(), fitted);
  for (const id of await applyTrimmed(fitted, items, today, pages)) choices[id] = { isOn: false, reason: { kind: 'forOnePage' } };
  applyVisibility(visible(), fitted);
  return { draft: fitted, choices };
}

/**
 * What the vacancy asks for, set against the CV: which requirement is shown by evidence on the CV, which the vault
 * could show but is left off, and which is not in the vault at all.
 */
export function applyRequirements(draft: ApplyDraft, items: VaultItem[]): ApplyRequirement[] {
  const seen = new Set<string>();
  const asked = [...draft.vacancy.matches, ...draft.vacancy.skillGap].filter((link) => link.skill && !seen.has(link.skill.toLowerCase()) && seen.add(link.skill.toLowerCase()));
  const entries = draft.cv.sections.flatMap((section) => section.entries.map((entry) => ({ entry, isOn: entry.isVisible && section.isVisible })));
  return asked.map((link) => {
    const key = link.skill.toLowerCase();
    const having = entries.filter(({ entry }) => items.find((item) => item.id === entry.sourceItemID)?.skills.some((skill) => skill.toLowerCase() === key) ?? false);
    const on = having.filter((pair) => pair.isOn);
    let state: ApplyCoverageState;
    if (on.length) state = { kind: 'shown', titles: on.map((pair) => pair.entry.title) };
    else if (having.length) state = { kind: 'available', entryIds: having.map((pair) => pair.entry.id) };
    else if (draft.cv.skills.some((skill) => skill.toLowerCase() === key)) state = { kind: 'named' };
    else state = { kind: 'missing' };
    return { skill: link.skill, text: link.requirement, state, isCovered: state.kind === 'shown' || state.kind === 'named' };
  });
}
