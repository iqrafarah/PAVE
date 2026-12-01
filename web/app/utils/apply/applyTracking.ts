import type { ApplyDeadlineDistance, ApplyDraft, ApplyInvitation, ApplyStatus, ApplyTimelineEvent, ApplyTracking, SwiftDate } from '~/types/apply';
import type { ProfileShare } from '~/types/share';
import { applyTracking, fromSwiftDate, toSwiftDate } from './applyDraft';
import { shareRecipient } from '../share/share';

// Where an application stands, as the user says it does (iOS ApplicationTracking, ApplicationInvitation,
// ApplicationTimeline, ApplicationDeadline and VacancyDeadlineFinder). PAVE sends nothing to an employer.

export const APPLY_STATUS_ORDER: ApplyStatus[] = ['concept', 'sent', 'interview', 'offer', 'rejected'];
/** The demo's invitation arrives this long after "Verstuurd". */
const INVITATION_DELAY_SECONDS = 3 * 60;
export const APPLY_TALK_MINUTES = 45;
const SLOT_HOURS = [10, 14, 11];
const DAY_MS = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Arrives a few minutes after sending, with three moments on the next working days from two days later. */
function invitationAfter(sentAt: SwiftDate): ApplyInvitation {
  const arrivesAt = sentAt + INVITATION_DELAY_SECONDS;
  const slots: SwiftDate[] = [];
  const day = startOfDay(fromSwiftDate(arrivesAt));
  day.setDate(day.getDate() + 2);
  while (slots.length < SLOT_HOURS.length) {
    if (day.getDay() !== 0 && day.getDay() !== 6) {
      slots.push(toSwiftDate(new Date(day.getFullYear(), day.getMonth(), day.getDate(), SLOT_HOURS[slots.length])));
    }
    day.setDate(day.getDate() + 1);
  }
  return { arrivesAt, slots, isRead: false, done: [] };
}

/** Sets the status and keeps when; the same status again changes nothing. "Verstuurd" plans the demo invitation once. */
export function applySetStatus(tracking: ApplyTracking, status: ApplyStatus, at: SwiftDate): ApplyTracking {
  const next: ApplyTracking = { ...tracking, history: [...tracking.history] };
  if (status !== tracking.status) {
    next.status = status;
    next.changedAt = at;
    next.history.push({ status, date: at });
  }
  if (status === 'sent' && !next.invitation) next.invitation = invitationAfter(at);
  return next;
}

/** Picks a moment of the invitation; the application then stands at "Gesprek". */
export function applyChooseSlot(tracking: ApplyTracking, slot: SwiftDate, at: SwiftDate): ApplyTracking {
  if (!tracking.invitation?.slots.includes(slot)) return tracking;
  return applySetStatus({ ...tracking, invitation: { ...tracking.invitation, chosen: slot, isRead: true } }, 'interview', at);
}

/** The invitation, once it has arrived. */
export function applyArrivedInvitation(tracking: ApplyTracking, now: Date) {
  const invitation = tracking.invitation;
  return invitation && now.getTime() >= fromSwiftDate(invitation.arrivesAt).getTime() ? invitation : null;
}

/** How close a deadline is, in whole days. */
export function applyDeadlineDistance(deadline: SwiftDate, now: Date): ApplyDeadlineDistance {
  const days = Math.round((startOfDay(fromSwiftDate(deadline)).getTime() - startOfDay(now).getTime()) / DAY_MS);
  if (days < 0) return { kind: 'overdue', days: -days };
  return days === 0 ? { kind: 'today' } : { kind: 'upcoming', days };
}

/** Overdue, today or tomorrow: worth a second look. */
export function applyDeadlineIsUrgent(distance: ApplyDeadlineDistance) {
  return distance.kind !== 'upcoming' || distance.days <= 1;
}

/** The distance to show for a draft: only while it is still a concept. */
export function applyOpenDeadline(draft: Pick<ApplyDraft, 'tracking'>, now: Date) {
  const tracking = applyTracking(draft);
  return tracking.status === 'concept' && tracking.deadline !== undefined ? applyDeadlineDistance(tracking.deadline, now) : null;
}

/**
 * Everything that happened with one application, from what you kept yourself: what is ahead first (the soonest on
 * top), then what happened, newest first.
 */
export function applyTimeline(tracking: ApplyTracking, now: Date, shares: ProfileShare[] = []): ApplyTimelineEvent[] {
  const past: ApplyTimelineEvent[] = tracking.history.map((change, index) => ({
    id: `status-${index}`,
    date: fromSwiftDate(change.date),
    what: { kind: 'status', status: change.status },
    isAhead: false,
  }));
  // What the shares of this application saw: made, looked at, stopped.
  for (const share of shares) {
    const recipient = shareRecipient(share);
    past.push({ id: `shared-${share.id}`, date: new Date(share.createdAt), what: { kind: 'shared', recipient }, isAhead: false });
    for (const look of share.looks) {
      past.push({ id: `look-${look.id}`, date: new Date(look.date), what: { kind: 'looked', by: look.viewerName, downloaded: look.action === 'download' }, isAhead: false });
    }
    if (share.revokedAt) past.push({ id: `stopped-${share.id}`, date: new Date(share.revokedAt), what: { kind: 'stoppedSharing', recipient }, isAhead: false });
  }
  const ahead: ApplyTimelineEvent[] = [];
  const invitation = applyArrivedInvitation(tracking, now);
  if (invitation) {
    past.push({ id: 'invited', date: fromSwiftDate(invitation.arrivesAt), what: { kind: 'invited' }, isAhead: false });
    if (invitation.chosen !== undefined) {
      const talk = fromSwiftDate(invitation.chosen);
      const event: ApplyTimelineEvent = { id: 'talk', date: talk, what: { kind: 'talk' }, isAhead: talk > now };
      (event.isAhead ? ahead : past).push(event);
    }
  }
  if (tracking.status === 'concept' && tracking.deadline !== undefined && fromSwiftDate(tracking.deadline) > now) {
    ahead.push({ id: 'deadline', date: fromSwiftDate(tracking.deadline), what: { kind: 'deadline' }, isAhead: true });
  }
  return [...ahead.sort((a, b) => a.date.getTime() - b.date.getTime()), ...past.sort((a, b) => b.date.getTime() - a.date.getTime())];
}

/** A deadline before none, the nearest first; otherwise the one changed last. */
export function applyListOrder(a: ApplyDraft, b: ApplyDraft) {
  const [x, y] = [applyTracking(a).deadline, applyTracking(b).deadline];
  if (x !== undefined && y !== undefined && x !== y) return x - y;
  if (x !== undefined && y === undefined) return -1;
  if (x === undefined && y !== undefined) return 1;
  return b.updatedAt - a.updatedAt;
}

// MARK: A closing date in the vacancy text

const KEYWORDS = ['sluitingsdatum', 'deadline', 'reageer', 'reageren', 'solliciteer', 'solliciteren', 'uiterlijk', 'vóór', 'voor', 't/m', 'tot en met', 'tot'];
const MONTHS: Record<string, number> = {
  januari: 1, jan: 1, februari: 2, feb: 2, maart: 3, mrt: 3, april: 4, apr: 4, mei: 5, juni: 6, jun: 6, juli: 7, jul: 7,
  augustus: 8, aug: 8, september: 9, sep: 9, sept: 9, oktober: 10, okt: 10, november: 11, nov: 11, december: 12, dec: 12,
};
const NUMERIC = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/g;
const WRITTEN =
  /\b(\d{1,2})\s+(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december|sept|jan|feb|mrt|apr|jun|jul|aug|sep|okt|nov|dec)\.?(?:\s+(\d{4}))?\b/gi;

function makeDate(day: number, month: number, year: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) return null;
  const date = new Date(year, month - 1, day);
  return date.getDate() === day ? date : null;
}

/** The sentence the date is in, at most about 140 characters. */
function sentenceAround(text: string, index: number, length: number) {
  const ends = '.!?\n';
  let start = index;
  while (start > 0 && start > index - 100) {
    if (ends.includes(text[start - 1]!) && start < index - 1) break;
    start -= 1;
  }
  let end = index + length;
  while (end < text.length && end < index + length + 60) {
    if (ends.includes(text[end]!)) break;
    end += 1;
  }
  return text.slice(start, end).trim();
}

/**
 * The closing date of a vacancy, when the text PAVE has of it says one ("reageren vóór 12 december"). Read from that
 * text only: no guess, and nothing when the text does not say it. The sentence it comes from goes along.
 */
export function applyFindDeadline(text: string, now: Date): { date: Date; quote: string } | null {
  const today = startOfDay(now);
  const candidates: { index: number; length: number; date: Date }[] = [];
  for (const match of text.matchAll(NUMERIC)) {
    let year = Number(match[3]);
    if (year < 100) year += 2000;
    const date = makeDate(Number(match[1]), Number(match[2]), year);
    if (date) candidates.push({ index: match.index, length: match[0].length, date });
  }
  for (const match of text.matchAll(WRITTEN)) {
    const month = MONTHS[match[2]!.toLowerCase()];
    if (!month) continue;
    const day = Number(match[1]);
    if (match[3]) {
      const date = makeDate(day, month, Number(match[3]));
      if (date) candidates.push({ index: match.index, length: match[0].length, date });
    } else {
      // Without a year: the first time that day comes, from today on.
      const thisYear = makeDate(day, month, now.getFullYear());
      const date = thisYear && thisYear < today ? makeDate(day, month, now.getFullYear() + 1) : thisYear;
      if (date) candidates.push({ index: match.index, length: match[0].length, date });
    }
  }
  for (const candidate of candidates.sort((a, b) => a.index - b.index)) {
    if (candidate.date < today) continue;
    const before = text.slice(Math.max(0, candidate.index - 40), candidate.index).toLowerCase();
    if (!KEYWORDS.some((keyword) => before.includes(keyword))) continue;
    return { date: candidate.date, quote: sentenceAround(text, candidate.index, candidate.length) };
  }
  return null;
}

/** An appointment for the calendar as an .ics file, made in the browser: nothing is sent anywhere. */
export function applyCalendarFile(event: { title: string; notes: string; start: Date; minutes?: number }) {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = (date: Date) => `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const moment = (date: Date) => `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00Z`;
  const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  const next = new Date(event.start.getFullYear(), event.start.getMonth(), event.start.getDate() + 1);
  const when = event.minutes
    ? [`DTSTART:${moment(event.start)}`, `DTEND:${moment(new Date(event.start.getTime() + event.minutes * 60_000))}`]
    : [`DTSTART;VALUE=DATE:${day(event.start)}`, `DTEND;VALUE=DATE:${day(next)}`];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PAVE//Sollicitatie//NL',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@pave`,
    `DTSTAMP:${moment(new Date())}`,
    ...when,
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(event.notes)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
