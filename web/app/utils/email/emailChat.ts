import type { EmailAddress, EmailAttachment, EmailMessage, EmailMessageBody, EmailThread } from '#shared/types/email';
import { ownAddresses } from './email';
import { EMAIL_JOINED, EMAIL_SOMEONE_ADDED, EMAIL_YOU_ADDED } from './emailMessages';

// A conversation read like Messages, as on iOS (EmailBubbleLayout, EmailJoinEvent, EmailForward, EmailAylaTask and the
// quoting in MIMEBuilder). Keep the two the same.

// What goes into the mail itself stays Dutch, as on iOS: it is the mail, not a text on the screen.
const EMAIL_FORWARD_MARKER = '---------- Doorgestuurd bericht ----------';
const EMAIL_FROM_LINE = (who: string) => `Van: ${who}`;
const EMAIL_DATE_LINE = (when: string) => `Datum: ${when}`;
const EMAIL_SUBJECT_LINE = (subject: string) => `Onderwerp: ${subject}`;
const EMAIL_TO_LINE = (who: string) => `Aan: ${who}`;
const EMAIL_CC_LINE = (who: string) => `Cc: ${who}`;
const EMAIL_QUOTE_LINE = (when: string, who: string) => `Op ${when} schreef ${who}:`;

/** A new time label after a quarter of an hour of silence. */
const PAUSE_MS = 15 * 60 * 1000;
const SUBJECT_PREFIX = /^\s*((re|aw|antw|antwoord|fw|fwd|wg|doorst|tr|sv|vs)(\[\d+\])?\s*:\s*)+/i;
const FORWARD_MARKER = /-{5,}\s*(Doorgestuurd bericht|Forwarded message|Original Message|Oorspronkelijk bericht)\s*-{5,}/i;
/** What Ayla takes for one file (aylaAttachments MAX_ATTACHMENT_LENGTH), less room for the name. */
const AYLA_MATERIAL_LENGTH = 19_900;

export interface EmailBubbleLayout {
  showsTime: boolean;
  isFirstOfRun: boolean;
  isLastOfRun: boolean;
}

function sameSender(a: EmailMessage, b: EmailMessage) {
  return a.isFromMe === b.isFromMe && a.from.address.toLowerCase() === b.from.address.toLowerCase();
}

/** The time only where a pause starts, messages of one sender close together, the tail on the last of a run. */
export function bubbleLayout(messages: EmailMessage[]): EmailBubbleLayout[] {
  const time = (message: EmailMessage) => new Date(message.date).getTime();
  return messages.map((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const showsTime = !previous || time(message) - time(previous) > PAUSE_MS;
    const nextStartsPause = !next || time(next) - time(message) > PAUSE_MS;
    return {
      showsTime,
      isFirstOfRun: showsTime || !previous || !sameSender(previous, message),
      isLastOfRun: nextStartsPause || !next || !sameSender(next, message),
    };
  });
}

/**
 * Someone new on the conversation, as WhatsApp shows it in a group: "Jij hebt Lisa toegevoegd" above the message that
 * first had them in To or Cc, by message id. Read from the mails themselves, so both sides see it.
 */
export function joinLines(messages: EmailMessage[], me: string | string[]): Record<string, string[]> {
  const seen = new Set([...ownAddresses(me), ...messages.filter((message) => message.isFromMe).map((message) => message.from.address.toLowerCase())]);
  const result: Record<string, string[]> = {};
  messages.forEach((message, index) => {
    const fresh: EmailAddress[] = [];
    for (const person of [message.from, ...message.to, ...message.cc]) {
      const key = person.address.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      fresh.push(person);
    }
    if (index === 0 || !fresh.length) return;
    const sender = message.from.address.toLowerCase();
    const lines: string[] = [];
    if (!message.isFromMe && fresh.some((person) => person.address.toLowerCase() === sender)) lines.push(EMAIL_JOINED(displayName(message.from)));
    const added = fresh.filter((person) => person.address.toLowerCase() !== sender).map(displayName).join(', ');
    if (added) lines.push(message.isFromMe ? EMAIL_YOU_ADDED(added) : EMAIL_SOMEONE_ADDED(displayName(message.from), added));
    result[message.id] = lines;
  });
  return result;
}

export function isPhoto(attachment: EmailAttachment) {
  return attachment.mimeType.startsWith('image/');
}

/** "Renée <renee@fontys.nl>", as people read it. */
function readable(person: EmailAddress) {
  return person.name?.trim() ? `${person.name.trim()} <${person.address}>` : person.address;
}

function longDate(isoDate: string) {
  return new Date(isoDate).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function forwardSubject(original: string) {
  const clean = original.replace(SUBJECT_PREFIX, '').trim();
  return clean ? `Fwd: ${clean}` : 'Fwd:';
}

/** "Doorsturen": your note on top and every message under it with its own header, oldest first, as Mail writes it. */
export function forwardBody(note: string, messages: EmailMessage[], bodies: Record<string, EmailMessageBody>) {
  const blocks = [...messages]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((message) => {
      const lines = [EMAIL_FORWARD_MARKER, EMAIL_FROM_LINE(readable(message.from)), EMAIL_DATE_LINE(longDate(message.date))];
      if (message.subject) lines.push(EMAIL_SUBJECT_LINE(message.subject));
      if (message.to.length) lines.push(EMAIL_TO_LINE(message.to.map(readable).join(', ')));
      if (message.cc.length) lines.push(EMAIL_CC_LINE(message.cc.map(readable).join(', ')));
      return `${lines.join('\n')}\n\n${bodies[message.id]?.text ?? ''}`;
    })
    .join('\n\n');
  const trimmed = note.trim();
  return trimmed ? `${trimmed}\n\n${blocks}` : blocks;
}

/** What you wrote above a forwarded message; the conversation shows "Doorgestuurd" and the original under it. */
export function splitForward(text: string) {
  const match = text.match(FORWARD_MARKER);
  if (!match || match.index === undefined) return { note: text, forwarded: null };
  return { note: text.slice(0, match.index).trim(), forwarded: text.slice(match.index + match[0].length).trim() };
}

/**
 * For someone you add: the earlier messages quoted under the reply, newest first, as mail programs quote. Each holds
 * only its new part, so none is repeated.
 */
export function quotedHistory(messages: EmailMessage[], bodies: Record<string, EmailMessageBody>) {
  return [...messages]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((message) => {
      const quoted = (bodies[message.id]?.text ?? '').split('\n').map((line) => `> ${line}`).join('\n');
      return `\n\n${EMAIL_QUOTE_LINE(longDate(message.date), readable(message.from))}\n${quoted}`;
    })
    .join('');
}

// Ayla's help (iOS EmailAylaTask). Her questions stay Dutch, as on iOS: they are what is sent to her, not what you read.
export type EmailAylaTask = 'summarize' | 'suggestReply' | 'improve';

const NO_INVENTING =
  'Verzin geen afspraken, tijden, namen, feiten of beloftes die niet in de mail of in mijn tekst staan. Weet je iets niet, laat dan een korte open plek zoals [dag].';

/** The latest messages, oldest first, with who sent each to whom spelled out and "Ik" for the user. */
export function aylaMaterial(thread: EmailThread, bodies: Record<string, EmailMessageBody>) {
  const mine = new Set(thread.messages.filter((message) => message.isFromMe).map((message) => message.from.address.toLowerCase()));
  const person = (address: EmailAddress, isMine: boolean) => (isMine ? 'Ik (de gebruiker)' : `${displayName(address)} <${address.address}>`);
  const blocks = thread.messages.slice(-8).map((message) => {
    const to = [...message.to, ...message.cc].map((entry) => person(entry, mine.has(entry.address.toLowerCase())));
    const files = bodies[message.id]?.attachments.map((file) => file.name) ?? [];
    const when = new Date(message.date).toLocaleString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const lines = [`Van: ${person(message.from, message.isFromMe)}`];
    if (to.length) lines.push(`Aan: ${to.join(', ')}`);
    lines.push(`Datum: ${when}`);
    if (files.length) lines.push(`Bijlagen: ${files.join(', ')}`);
    return `${lines.join('\n')}\n\n${bodies[message.id]?.text ?? ''}`;
  });
  const subject = threadSubject(thread);
  const text = (subject ? `Onderwerp: ${subject}\n\n` : '') + blocks.join('\n\n---\n\n');
  return text.slice(-AYLA_MATERIAL_LENGTH);
}

export function aylaQuestion(task: EmailAylaTask, thread: EmailThread, wish: string) {
  const to = [...thread.messages].reverse().find((message) => !message.isFromMe);
  const name = to ? displayName(to.from) : participantNames(thread);
  const asked = wish.trim();
  if (task === 'summarize') {
    const today = new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return `Vat het e-mailgesprek in het bestand voor mij samen. Bij elk bericht staat wie het stuurde en aan wie; "Ik (de gebruiker)" ben ik, alle anderen zijn andere mensen. Vandaag is het ${today}.

Denk eerst na voordat je schrijft: wie schreef wie, wie vraagt of biedt wat aan wie, en wie stuurde het laatste bericht. Haal mij en de ander nooit door elkaar: heb ik zelf iets gevraagd, dan schrijf je "Je vroeg {naam} …", vraagt de ander iets, dan "{naam} vraagt je …".

Schrijf in de je-vorm tegen mij, in gewone taal, in hooguit drie korte zinnen:
1. Waar het over gaat en wie wat wil.
2. Hoe het nu staat: wacht ik op antwoord van iemand, of wacht iemand op mij?
3. Wat ik nog moet doen en wanneer, maar alleen als dat er echt staat.
Noem alleen wat er staat; zeg niet wat er ontbreekt en verzin niets. Geef alleen de samenvatting, zonder kopjes of nummers.`;
  }
  if (task === 'suggestReply') {
    const what = asked ? ` Wat ik wil zeggen: ${asked}.` : '';
    return `Schrijf een kort, vriendelijk antwoord op de laatste e-mail van ${name} in het bestand, in de taal van die mail, dat ik zo kan versturen.${what} Lees eerst goed waar de mail over gaat en antwoord daarop. ${NO_INVENTING} Geef alleen de tekst van het antwoord, zonder onderwerp en zonder uitleg.`;
  }
  return `Ik antwoord op de laatste e-mail van ${name} in het bestand. Dit heb ik getypt: "${asked}". Lees eerst waar de mail over gaat. Maak van mijn tekst een duidelijk, vriendelijk en foutloos antwoord op die mail, in de taal van de mail, met een aanhef en afsluiting die passen bij hoe ${name} schrijft. Houd precies wat ik bedoel; maak het niet veel langer. ${NO_INVENTING} Geef alleen de tekst van het antwoord, zonder onderwerp en zonder uitleg.`;
}
