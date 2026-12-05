/**
 * Typing a date in the evidence form: a day as dd-mm-jjjj (Behaald op) or a month as mm-jjjj (Periode). The dashes
 * come by themselves while you type, and the value of the draft is the date as `YYYY-MM-DD` or `YYYY-MM`.
 */
export type VaultDateMode = 'day' | 'month';

export type VaultDateStatus = 'empty' | 'incomplete' | 'invalid' | 'valid';

/** Which part of a date that does not exist is wrong, so the message can name it; 'several' when more than one is. */
export type VaultDateWrongPart = 'day' | 'month' | 'year' | 'several';

export interface VaultDateParse {
  status: VaultDateStatus;
  value: string;
  wrongPart?: VaultDateWrongPart;
}

const SEGMENT_LENGTHS: Record<VaultDateMode, number[]> = { day: [2, 2, 4], month: [2, 4] };
const DIGIT = /\d/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MONTH = /^(\d{4})-(\d{2})$/;
const TYPED_DAY = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/;
const TYPED_MONTH = /^(\d{1,2})[-/. ](\d{4})$/;
const SEPARATOR = /[-/. ]/;
// The most days a month can have in any year: February has 29 in a leap year.
const MOST_DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const VAULT_FIRST_YEAR = 1900;
// Evidence is about something you did or got, so it is never in a later year (iOS does not allow a date after today).
export const VAULT_LAST_YEAR = new Date().getFullYear();

/** Whether a draft value is a whole date of this kind, as the form saves it. */
export function isVaultDateValue(value: string, mode: VaultDateMode) {
  return parseVaultDateText(toVaultDateText(value, mode), mode).status === 'valid';
}

/** `2026-03-15` as `15-03-2026`, `2026-03` as `03-2026`. Anything else (something half typed) stays as it is. */
export function toVaultDateText(value: string, mode: VaultDateMode) {
  const day = ISO_DAY.exec(value);
  if (mode === 'day' && day) return `${day[3]}-${day[2]}-${day[1]}`;
  const month = ISO_MONTH.exec(value.slice(0, 7));
  if (mode === 'month' && month) return `${month[2]}-${month[1]}`;
  return value;
}

/**
 * What you typed, with the dashes put in: `15032026` becomes `15-03-2026`, and `5-3-2026` becomes `05-03-2026` because
 * a dash, slash, dot or space after one digit closes the day or month. While deleting no dash is added, so backspace
 * keeps working. A pasted `2026-03-15` is turned around.
 */
export function formatTypedVaultDate(raw: string, mode: VaultDateMode, isDeleting = false) {
  const trimmed = raw.trim();
  if (ISO_DAY.test(trimmed) || ISO_MONTH.test(trimmed)) return toVaultDateText(trimmed, mode);

  const lengths = SEGMENT_LENGTHS[mode];
  const segments: string[] = [];
  let current = '';
  let isLastComplete = false;
  for (const character of raw) {
    if (segments.length === lengths.length) break;
    if (DIGIT.test(character)) {
      current += character;
      isLastComplete = false;
      if (current.length === lengths[segments.length]) {
        segments.push(current);
        current = '';
        isLastComplete = true;
      }
    } else if (current) {
      const isYear = segments.length === lengths.length - 1;
      segments.push(isYear ? current : current.padStart(2, '0'));
      current = '';
      isLastComplete = !isYear;
    }
  }
  if (current && segments.length < lengths.length) segments.push(current);

  const text = segments.join('-');
  const isWaitingForNext = isLastComplete && segments.length > 0 && segments.length < lengths.length;
  return isWaitingForNext && !isDeleting ? `${text}-` : text;
}

/** What the text is: still empty, not finished, a date that does not exist (31-02-2026), or a date. */
export function parseVaultDateText(text: string, mode: VaultDateMode): VaultDateParse {
  const trimmed = text.trim();
  if (!trimmed) return { status: 'empty', value: '' };

  // A part that cannot exist is said as soon as it is typed, not only once the whole date is there.
  const wrongParts = findWrongParts(trimmed, mode);
  if (wrongParts.length > 0) {
    return { status: 'invalid', value: trimmed, wrongPart: wrongParts.length > 1 ? 'several' : wrongParts[0] };
  }

  if (mode === 'day') {
    const match = TYPED_DAY.exec(trimmed);
    if (!match) return { status: 'incomplete', value: trimmed };
    return { status: 'valid', value: `${match[3]}-${pad(Number(match[2]))}-${pad(Number(match[1]))}` };
  }

  const match = TYPED_MONTH.exec(trimmed);
  if (!match) return { status: 'incomplete', value: trimmed };
  return { status: 'valid', value: `${match[2]}-${pad(Number(match[1]))}` };
}

/**
 * The parts that are wrong in what you typed so far. A day or month counts once it has two digits or something comes
 * after it, so `1` (that may become 12) is not judged yet; a year once it has four digits. Until the year is there,
 * February may have 29 days.
 */
function findWrongParts(text: string, mode: VaultDateMode): VaultDateWrongPart[] {
  const parts = text.split(SEPARATOR);
  const yearIndex = mode === 'day' ? 2 : 1;
  const finished = (index: number) => {
    const part = parts[index];
    if (!part || !/^\d+$/.test(part)) return null;
    const isDone = index === yearIndex ? part.length === 4 : part.length >= 2 || index < parts.length - 1;
    return isDone ? Number(part) : null;
  };

  const day = mode === 'day' ? finished(0) : null;
  const month = finished(mode === 'day' ? 1 : 0);
  const year = finished(yearIndex);
  const isMonthWrong = month !== null && (month < 1 || month > 12);
  const isYearWrong = year !== null && (year < VAULT_FIRST_YEAR || year > VAULT_LAST_YEAR);
  let isDayWrong = day !== null && (day < 1 || day > 31);
  if (day !== null && month !== null && !isDayWrong && !isMonthWrong) {
    const mostDays = year !== null && !isYearWrong ? daysInMonth(month, year) : MOST_DAYS_IN_MONTH[month - 1]!;
    isDayWrong = day > mostDays;
  }

  const wrongParts: VaultDateWrongPart[] = [];
  if (isDayWrong) wrongParts.push('day');
  if (isMonthWrong) wrongParts.push('month');
  if (isYearWrong) wrongParts.push('year');
  return wrongParts;
}

function daysInMonth(month: number, year: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(number: number) {
  return String(number).padStart(2, '0');
}
