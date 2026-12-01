import type { AylaAppAction, AylaReply } from '~/types/ayla';

// What Ayla does in the app with her answer (iOS AylaAppAction.swift). The server only sends the web what the web
// carries out (`WEB_ACTIONS` in the Ayla function); names of folders, evidence and chats are the user's own words and
// are looked up here.

export type AylaStepState = 'waiting' | 'running' | 'done' | 'failed';

/** One thing Ayla does in the app, as a line you can follow. */
export interface AylaActionStep {
  id: number;
  title: string;
  state: AylaStepState;
}

export interface NamedThing {
  id: string;
  name: string;
}

/** As many steps as one answer carries; a job with more goes on in a next round. */
export const AYLA_STEPS_PER_ROUND = 4;
/** At most this many rounds of her own per question, so she cannot keep going in circles. */
export const AYLA_MAX_FOLLOW_UP_ROUNDS = 3;
/** The words that stand in for a round of her own; never shown or stored as the user's. */
export const AYLA_FOLLOW_UP_TEXT = '(vervolg)';

/** "on" or "off" as a choice; null when the value is something else. */
export function actionIsOn(action: AylaAppAction): boolean | null {
  const value = action.value?.toLowerCase() ?? '';
  if (['on', 'aan', 'true', 'ja'].includes(value)) return true;
  if (['off', 'uit', 'false', 'nee'].includes(value)) return false;
  return null;
}

/**
 * "Verval" of a chat as the web keeps it: a number of days, 0 for never, null to follow the account; undefined when
 * the value is none of these.
 */
export function actionExpiryDays(action: AylaAppAction): number | null | undefined {
  const value = action.value?.toLowerCase() ?? '';
  if (['never', 'nooit', '0'].includes(value)) return 0;
  if (['default', 'standaard'].includes(value)) return null;
  const days = Number(value);
  return Number.isInteger(days) && days >= 1 && days <= 365 ? days : undefined;
}

const SMALL_WORDS = new Set(['bij', 'van', 'voor', 'in', 'op', 'de', 'het', 'een', 'en', 'mijn', 'over', 'met']);

/** Lowercase, without punctuation, accents or a leading "de map" and the like. */
function plainName(text: string) {
  return text
    .toLocaleLowerCase('nl')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/["'“”‘’.,!?]/g, '')
    .replace(/[-–/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:(?:de|het|mijn|mn|map|bewijs|bewijsstuk|chat|gesprek|plan|project|over) )+/, '')
    .trim();
}

/**
 * The thing a name means: the same name first, then a name that contains it, then one that has all its words, then a
 * name it contains. Null when nothing fits, or when more than one thing fits equally well.
 */
export function bestNamed<T extends NamedThing>(name: string | null | undefined, things: T[]): T | null {
  if (!name) return null;
  const asked = plainName(name);
  if (asked.length < 2) return null;
  const named = things.map((thing) => ({ thing, name: plainName(thing.name) }));
  const same = named.find((entry) => entry.name === asked);
  if (same) return same.thing;
  const words = asked.split(' ').filter((word) => !SMALL_WORDS.has(word));
  const rounds: ((entry: { name: string }) => boolean)[] = [
    (entry) => entry.name.includes(asked),
    (entry) => words.length > 0 && words.every((word) => entry.name.includes(word)),
    (entry) => entry.name.length >= 3 && asked.includes(entry.name),
  ];
  for (const fits of rounds) {
    const found = named.filter(fits);
    if (found.length === 1) return found[0]!.thing;
    if (!found.length) continue;
    // Several fit: the shortest name is the closest one, unless two are as close.
    const shortest = Math.min(...found.map((entry) => entry.name.length));
    const closest = found.filter((entry) => entry.name.length === shortest);
    return closest.length === 1 ? closest[0]!.thing : null;
  }
  return null;
}

/** What her newest answer wants to do once the user says Ja (deleting, signing out); empty when nothing waits. */
export function actionsWaitingForYes(reply: AylaReply | null | undefined): AylaAppAction[] {
  const actions = reply?.actions ?? [];
  return actions.some((action) => action.confirm) ? actions : [];
}

/** The actions to carry out at once: what needs a Ja first is never among them. */
export function actionsToRun(reply: AylaReply | null | undefined): AylaAppAction[] {
  const actions = reply?.actions ?? [];
  return actions.some((action) => action.confirm) ? [] : actions;
}

export interface CalendarMoment {
  year: number;
  month: number;
  day: number;
  // Missing for a whole day.
  time: { hour: number; minute: number } | null;
  repeats: 'daily' | 'weekly' | 'monthly' | null;
}

const CALENDAR_VALUE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?(?: (daily|weekly|monthly))?$/;

/** A day (2026-12-03) or a day and time (2026-12-03T14:30), with daily, weekly or monthly after it when it repeats. */
export function parseCalendarMoment(value: string | null | undefined): CalendarMoment | null {
  const match = CALENDAR_VALUE.exec(value?.trim() ?? '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  const time = match[4] ? { hour: Number(match[4]), minute: Number(match[5]) } : null;
  if (time && (time.hour > 23 || time.minute > 59)) return null;
  return { year, month, day, time, repeats: (match[6] as CalendarMoment['repeats']) ?? null };
}

const two = (value: number) => String(value).padStart(2, '0');

function calendarText(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/**
 * An appointment as a calendar file (RFC 5545) the user opens in their own calendar: the web cannot write to a
 * calendar itself. A time is the time on the user's own clock; a day without a time is a whole day. With a reminder,
 * as the iPhone sets one.
 */
export function buildCalendarFile(title: string, moment: CalendarMoment, uid: string, now = new Date()): string {
  const day = `${moment.year}${two(moment.month)}${two(moment.day)}`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PAVE//Ayla//NL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${uid}@pave`, `DTSTAMP:${stamp}`];
  if (moment.time) {
    const end = new Date(Date.UTC(moment.year, moment.month - 1, moment.day, moment.time.hour + 1, moment.time.minute));
    lines.push(`DTSTART:${day}T${two(moment.time.hour)}${two(moment.time.minute)}00`);
    lines.push(`DTEND:${end.getUTCFullYear()}${two(end.getUTCMonth() + 1)}${two(end.getUTCDate())}T${two(end.getUTCHours())}${two(end.getUTCMinutes())}00`);
  } else {
    const next = new Date(Date.UTC(moment.year, moment.month - 1, moment.day + 1));
    lines.push(`DTSTART;VALUE=DATE:${day}`);
    lines.push(`DTEND;VALUE=DATE:${next.getUTCFullYear()}${two(next.getUTCMonth() + 1)}${two(next.getUTCDate())}`);
  }
  if (moment.repeats) lines.push(`RRULE:FREQ=${moment.repeats.toUpperCase()}`);
  lines.push(`SUMMARY:${calendarText(title)}`);
  // An hour before a time; at nine in the morning of a whole day.
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${calendarText(title)}`, `TRIGGER:${moment.time ? '-PT1H' : 'PT9H'}`, 'END:VALARM');
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

/** A name for the file from the title, without anything a file system minds. */
export function calendarFileName(title: string) {
  const name = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${name || 'afspraak'}.ics`;
}

/** The appointments her answer puts ready (addToCalendar), for the cards under it. */
export function getCalendarEvents(reply: AylaReply | null | undefined) {
  return (reply?.actions ?? []).flatMap((action) => {
    const moment = action.do === 'addToCalendar' ? parseCalendarMoment(action.value) : null;
    return moment && action.target ? [{ title: action.target, moment }] : [];
  });
}

/** "Kies zelf" in the user's own words ("laat mij zelf kiezen", "ik kies zelf"), not only the label of the button. */
export function wantsToChooseItems(text: string) {
  const said = text.toLocaleLowerCase('nl').replace(/[.,!…]/g, ' ').replace(/\s+/g, ' ').trim();
  return said.split(' ').length <= 6 && /\b(kies|kiezen)\b/.test(said) && /\b(zelf|mezelf)\b/.test(said) && !said.includes('?');
}
