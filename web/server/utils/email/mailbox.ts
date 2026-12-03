import { ImapFlow, type ListResponse } from 'imapflow';
import { simpleParser, type AddressObject, type ParsedMail } from 'mailparser';
import nodemailer from 'nodemailer';
import type { EmailAddress, EmailAttachment, EmailErrorCode, EmailMessage, EmailMessageBody, EmailRef, EmailTrashedMessage } from '#shared/types/email';
import { isAutomatedMail, stripQuotedText } from './threading';

// iCloud Mail, the mail Mail on the Mac reads too (iOS ICloudMailbox; keep the two the same). Apple offers no sign-in
// for other apps, so it works like any mail program: IMAP to read, SMTP to send, with an app-specific password. Each
// call opens its own connection and closes it again; nothing of the mail is kept on the server.

const IMAP_HOST = 'imap.mail.me.com';
const SMTP_HOST = 'smtp.mail.me.com';
const INBOX = 'INBOX';
/** The newest messages read for the list: the inbox, and more of Verzonden, because that is how PAVE learns who you write with. */
const RECENT_INBOX = 100;
const RECENT_SENT = 200;
const SENT_NAMES = ['Sent Messages', 'Sent', 'Verzonden', 'Sent Items'];
const TRASH_NAMES = ['Deleted Messages', 'Trash', 'Prullenmand', 'Verwijderde berichten', 'Deleted Items'];
const HEADER_FIELDS = [
  'from', 'to', 'cc', 'subject', 'date', 'message-id', 'in-reply-to', 'references',
  'list-unsubscribe', 'list-id', 'precedence', 'auto-submitted', 'content-type',
  'x-forwarded-for', 'x-ms-exchange-inbox-rules-loop',
];
/** iCloud allows about 20 MB per message, and base64 makes files a third bigger. */
export const MAX_ATTACHMENTS_SIZE = 15 * 1024 * 1024;

export interface MailCredentials {
  address: string;
  loginName: string;
  password: string;
}

export class MailError extends Error {
  constructor(
    public code: EmailErrorCode,
    public detail?: string,
  ) {
    super(detail ?? code);
  }
}

const NETWORK_CODES = new Set(['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'NoConnection', 'ETIMEOUT']);

function toMailError(error: unknown, whenRefused: EmailErrorCode): MailError {
  if (error instanceof MailError) return error;
  const value = error as { authenticationFailed?: boolean; code?: string; responseCode?: number; responseText?: string; response?: string; message?: string };
  if (value?.authenticationFailed || value?.code === 'EAUTH' || value?.responseCode === 535) return new MailError(whenRefused);
  if (value?.code && NETWORK_CODES.has(value.code)) return new MailError('network');
  return new MailError('server', value?.responseText ?? value?.response ?? value?.message);
}

/**
 * What iCloud last said was wrong, per connection. imapflow does not throw when a MOVE, COPY or STORE is refused: it
 * logs a warning and returns false. Without this a refused delete looked like a done one, and the conversation came
 * back at the next look.
 */
const lastProblem = new WeakMap<ImapFlow, { text: string | null }>();

function problemOf(imap: ImapFlow) {
  return lastProblem.get(imap)?.text ?? 'iCloud gaf geen reden';
}

function client(user: string, password: string) {
  const problem = { text: null as string | null };
  const note = (entry: { err?: { responseText?: string; message?: string }; msg?: string } | undefined) => {
    problem.text = entry?.err?.responseText ?? entry?.err?.message ?? problem.text;
  };
  const quiet = () => {};
  const imap = new ImapFlow({
    host: IMAP_HOST,
    port: 993,
    secure: true,
    auth: { user, pass: password },
    logger: { debug: quiet, info: quiet, warn: note, error: note },
    connectionTimeout: 20_000,
    greetingTimeout: 15_000,
    socketTimeout: 60_000,
  });
  lastProblem.set(imap, problem);
  return imap;
}

/**
 * Moves messages and fails loudly when iCloud refuses. Without MOVE (not iCloud, but never risk it) it copies first and
 * only removes the originals once the copy is there: imapflow's own fallback deletes them even when the copy failed.
 */
async function moveMessages(imap: ImapFlow, uids: number[], destination: string) {
  if (imap.capabilities.has('MOVE')) {
    const moved = await imap.messageMove(uids, destination, { uid: true });
    if (!moved) throw new MailError('server', `Verplaatsen naar ${destination} mislukt: ${problemOf(imap)}`);
    return;
  }
  const copied = await imap.messageCopy(uids, destination, { uid: true });
  if (!copied) throw new MailError('server', `Kopiëren naar ${destination} mislukt: ${problemOf(imap)}`);
  if (!(await imap.messageDelete(uids, { uid: true }))) throw new MailError('server', `Verwijderen mislukt: ${problemOf(imap)}`);
}

/** One IMAP session: log in, do the work, log out; a refused login means the password no longer works. */
async function session<T>(credentials: MailCredentials, work: (imap: ImapFlow) => Promise<T>): Promise<T> {
  const imap = client(credentials.loginName, credentials.password);
  imap.on('error', () => {});
  try {
    await imap.connect();
  } catch (error) {
    throw toMailError(error, 'expired');
  }
  try {
    return await work(imap);
  } catch (error) {
    throw toMailError(error, 'server');
  } finally {
    await imap.logout().catch(() => imap.close());
  }
}

/**
 * Checks the address and password by logging in once. Apple asks for the whole address, though some accounts only take
 * the part before the @. Returns the user name that worked.
 */
export async function verifyLogin(address: string, password: string) {
  const names = [address, address.split('@')[0] ?? ''].filter((name, index, all) => name && all.indexOf(name) === index);
  for (const name of names) {
    const imap = client(name, password);
    imap.on('error', () => {});
    try {
      await imap.connect();
      await imap.logout().catch(() => imap.close());
      return name;
    } catch (error) {
      const mailError = toMailError(error, 'wrong_password');
      if (mailError.code !== 'wrong_password') throw mailError;
    }
  }
  throw new MailError('wrong_password');
}

/**
 * The folder iCloud itself marks for this use, as iOS does (ICloudMailbox.findSentFolder); then one of iCloud's own
 * names. A folder that only looks like it by name (imapflow guesses "daafheijnekamp@gmail.com/Sent", a leftover of
 * another account) comes last: taking it made every message in it count as one you wrote.
 */
function findFolder(folders: ListResponse[], specialUse: string, names: string[]) {
  return (
    folders.find((folder) => folder.specialUse === specialUse && folder.specialUseSource === 'extension')?.path ??
    folders.find((folder) => names.some((name) => name.toLowerCase() === folder.path.toLowerCase()))?.path ??
    folders.find((folder) => folder.specialUse === specialUse)?.path ??
    null
  );
}

async function folderOf(imap: ImapFlow, specialUse: string, names: string[], create: boolean) {
  const found = findFolder(await imap.list(), specialUse, names);
  if (found || !create) return found;
  // A new iCloud account has no Verzonden or bin until Mail first uses one: it gets iCloud's own name.
  await imap.mailboxCreate(names[0]!).catch(() => null);
  return names[0]!;
}

function addresses(value: AddressObject | AddressObject[] | undefined): EmailAddress[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return list.flatMap((entry) => entry.value).filter((entry) => entry.address).map((entry) => ({ name: entry.name || null, address: entry.address!.toLowerCase() }));
}

function references(parsed: ParsedMail) {
  const value = parsed.references;
  return Array.isArray(value) ? value : value ? value.split(/\s+/).filter(Boolean) : [];
}

const ADDRESS = /[^\s<>,;"]+@[^\s<>,;"]+\.[^\s<>,;"]+/g;

/**
 * Your other addresses that forward to iCloud, as the forwarding mailbox wrote it into the mail itself (iOS
 * ICloudMailbox.forwardingAddresses): Gmail adds "X-Forwarded-For: you@gmail.com you@icloud.com", Outlook
 * "X-MS-Exchange-Inbox-Rules-Loop: you@outlook.com". So nobody has to tell PAVE which addresses are theirs.
 */
export function forwardingAddresses(headers: Map<string, unknown>, me: string) {
  const values = [headers.get('x-forwarded-for'), headers.get('x-ms-exchange-inbox-rules-loop')].map((value) => String(value ?? ''));
  return values.flatMap((value) => value.match(ADDRESS) ?? []).map((address) => address.toLowerCase()).filter((address) => address !== me);
}

/** The newest messages of the inbox and of Verzonden, headers only; and the addresses that forward to this mailbox. */
export function recentMessages(credentials: MailCredentials) {
  const me = credentials.address.toLowerCase();
  return session(credentials, async (imap) => {
    const sent = await folderOf(imap, '\\Sent', SENT_NAMES, false);
    const messages: EmailMessage[] = [];
    const forwarding = new Set<string>();
    for (const folder of [INBOX, sent].filter((name): name is string => Boolean(name))) {
      const isSent = folder === sent;
      const lock = await imap.getMailboxLock(folder, { readOnly: true });
      try {
        const box = imap.mailbox;
        const count = box ? box.exists : 0;
        if (!count) continue;
        const first = Math.max(1, count - (isSent ? RECENT_SENT : RECENT_INBOX) + 1);
        const rows = await imap.fetchAll(`${first}:*`, { uid: true, flags: true, internalDate: true, headers: HEADER_FIELDS });
        for (const row of rows) {
          if (!row.headers) continue;
          const parsed = await simpleParser(row.headers, { skipHtmlToText: true, skipTextToHtml: true, skipImageLinks: true });
          const from = addresses(parsed.from)[0] ?? { name: null, address: me };
          const isFromMe = isSent || from.address === me;
          if (!isSent) for (const address of forwardingAddresses(parsed.headers, me)) forwarding.add(address);
          const contentType = String(parsed.headers.get('content-type') && (parsed.headers.get('content-type') as { value?: string }).value || '');
          const internal = row.internalDate ? new Date(row.internalDate) : null;
          messages.push({
            id: `${folder}:${row.uid}`,
            ref: { folder, uid: row.uid },
            messageId: parsed.messageId ?? null,
            inReplyTo: parsed.inReplyTo ?? null,
            references: references(parsed),
            from,
            to: addresses(parsed.to),
            cc: addresses(parsed.cc),
            subject: parsed.subject ?? '',
            date: (parsed.date ?? internal ?? new Date(0)).toISOString(),
            isRead: isFromMe || Boolean(row.flags?.has('\\Seen')),
            isFromMe,
            hasAttachments: contentType.toLowerCase() === 'multipart/mixed',
            isAutomated: !isFromMe && isAutomatedMail(parsed.headers, from.address),
          });
        }
      } finally {
        lock.release();
      }
    }
    return { messages, forwarding };
  });
}

function byFolder(refs: EmailRef[]) {
  const groups = new Map<string, number[]>();
  for (const ref of refs) groups.set(ref.folder, [...(groups.get(ref.folder) ?? []), ref.uid]);
  return groups;
}

async function parsedMessages(imap: ImapFlow, folder: string, uids: number[]) {
  const lock = await imap.getMailboxLock(folder, { readOnly: true });
  try {
    const rows = await imap.fetchAll(uids, { uid: true, source: true }, { uid: true });
    const result: { uid: number; parsed: ParsedMail }[] = [];
    for (const row of rows) {
      if (row.source) result.push({ uid: row.uid, parsed: await simpleParser(row.source) });
    }
    return result;
  } finally {
    lock.release();
  }
}

function attachmentsOf(parsed: ParsedMail): EmailAttachment[] {
  return parsed.attachments
    .map((attachment, index) => ({ attachment, index }))
    // Pictures inside the HTML (a logo in a signature) are not files someone sent.
    .filter(({ attachment }) => attachment.contentDisposition !== 'inline' || !attachment.contentId)
    .map(({ attachment, index }) => ({
      index,
      name: attachment.filename || `Bijlage ${index + 1}`,
      mimeType: attachment.contentType,
      size: attachment.size,
    }));
}

function htmlToText(html: string) {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n');
}

/** HTML worth showing as it was written: the plain text loses its tables, lists and pictures (iOS EmailMessage.html). */
const FORMATTED = /<(table|ul|ol|img)\b/i;
const MAX_HTML = 500_000;

/** The messages with their text (only the new part) and their files. */
export function loadBodies(credentials: MailCredentials, refs: EmailRef[]) {
  return session(credentials, async (imap) => {
    const bodies: EmailMessageBody[] = [];
    for (const [folder, uids] of byFolder(refs)) {
      for (const { uid, parsed } of await parsedMessages(imap, folder, uids)) {
        const html = typeof parsed.html === 'string' ? parsed.html : null;
        const text = parsed.text ?? (html ? htmlToText(html) : '');
        bodies.push({
          id: `${folder}:${uid}`,
          text: stripQuotedText(text),
          html: html && FORMATTED.test(html) ? html.slice(0, MAX_HTML) : null,
          attachments: attachmentsOf(parsed),
        });
      }
    }
    return bodies;
  });
}

export function attachment(credentials: MailCredentials, ref: EmailRef, index: number) {
  return session(credentials, async (imap) => {
    const [found] = await parsedMessages(imap, ref.folder, [ref.uid]);
    const file = found?.parsed.attachments[index];
    if (!file) throw new MailError('not_found');
    return { name: file.filename || `Bijlage ${index + 1}`, mimeType: file.contentType, content: file.content };
  });
}

export function markRead(credentials: MailCredentials, refs: EmailRef[]) {
  return session(credentials, async (imap) => {
    for (const [folder, uids] of byFolder(refs)) {
      const lock = await imap.getMailboxLock(folder);
      try {
        if (!(await imap.messageFlagsAdd(uids, ['\\Seen'], { uid: true }))) throw new MailError('server', `Als gelezen markeren mislukt: ${problemOf(imap)}`);
      } finally {
        lock.release();
      }
    }
  });
}

/** Always into the mailbox's own bin, as Mail does, so it can be brought back from there. */
export function trash(credentials: MailCredentials, refs: EmailRef[]) {
  return session(credentials, async (imap) => {
    const bin = await folderOf(imap, '\\Trash', TRASH_NAMES, true);
    if (!bin) throw new MailError('server', 'Er is geen prullenmand in je mailbox gevonden.');
    for (const [folder, uids] of byFolder(refs)) {
      if (folder === bin) continue;
      const lock = await imap.getMailboxLock(folder);
      try {
        await moveMessages(imap, uids, bin);
      } finally {
        lock.release();
      }
    }
  });
}

/**
 * Out of the bin again, back to the folder each came from (iOS ICloudMailbox.restore). Found by Message-ID, since a
 * message gets a new UID in the bin. Nothing found means the bin was emptied: gone for good.
 */
export function restore(credentials: MailCredentials, messages: EmailTrashedMessage[]) {
  return session(credentials, async (imap) => {
    const bin = await folderOf(imap, '\\Trash', TRASH_NAMES, false);
    if (!bin) throw new MailError('gone_for_good');
    let restored = 0;
    const groups = new Map<string, string[]>();
    for (const item of messages) groups.set(item.folder, [...(groups.get(item.folder) ?? []), item.messageId]);
    for (const [folder, ids] of groups) {
      // Verzonden may be missing now too; then it comes back.
      const exists = (await imap.list()).some((entry) => entry.path === folder);
      if (!exists) await imap.mailboxCreate(folder).catch(() => null);
      const lock = await imap.getMailboxLock(bin);
      try {
        const uids: number[] = [];
        for (const id of ids) {
          for (const value of [id, id.replace(/^<|>$/g, '')]) {
            const found = await imap.search({ header: { 'message-id': value } }, { uid: true });
            if (found && found.length) {
              uids.push(...found);
              break;
            }
          }
        }
        if (!uids.length) continue;
        await moveMessages(imap, [...new Set(uids)], folder);
        restored += uids.length;
      } finally {
        lock.release();
      }
    }
    if (!restored) throw new MailError('gone_for_good');
  });
}

/** The files of messages already in the mailbox, to send along again when forwarding. */
export function storedAttachments(credentials: MailCredentials, refs: { folder: string; uid: number; index: number }[]) {
  return session(credentials, async (imap) => {
    const files: { name: string; mimeType: string; content: Buffer }[] = [];
    const groups = new Map<string, Set<number>>();
    for (const ref of refs) groups.set(ref.folder, new Set([...(groups.get(ref.folder) ?? []), ref.uid]));
    for (const [folder, uids] of groups) {
      for (const { uid, parsed } of await parsedMessages(imap, folder, [...uids])) {
        for (const ref of refs.filter((entry) => entry.folder === folder && entry.uid === uid)) {
          const file = parsed.attachments[ref.index];
          if (file) files.push({ name: file.filename || `Bijlage ${ref.index + 1}`, mimeType: file.contentType, content: file.content });
        }
      }
    }
    return files;
  });
}

export interface OutgoingMail {
  senderName: string | null;
  to: EmailAddress[];
  cc: EmailAddress[];
  subject: string;
  text: string;
  inReplyTo: string | null;
  references: string[];
  attachments: { name: string; mimeType: string; content: Buffer }[];
}

/** Sends over SMTP, then puts a copy in Verzonden, which over SMTP is up to the app. Not worth failing the send over. */
export async function send(credentials: MailCredentials, mail: OutgoingMail) {
  // Built once with nodemailer's stream transport (nothing is sent), so the same bytes go over SMTP and into Verzonden.
  // Not MailComposer from nodemailer/lib/…: that import of a folder breaks the server once it is built for Netlify.
  const built = await nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' }).sendMail({
    from: { name: mail.senderName ?? '', address: credentials.address },
    to: mail.to.map((person) => ({ name: person.name ?? '', address: person.address })),
    cc: mail.cc.map((person) => ({ name: person.name ?? '', address: person.address })),
    subject: mail.subject,
    text: mail.text,
    inReplyTo: mail.inReplyTo ?? undefined,
    references: mail.references.length ? mail.references : undefined,
    attachments: mail.attachments.map((file) => ({ filename: file.name, contentType: file.mimeType, content: file.content })),
  });
  const raw = built.message as Buffer;
  const messageId = built.messageId;

  // Logging in to iCloud for the copy in Verzonden takes about as long as sending: both at once, so sending does not
  // wait for one and then the other. The copy is only added once SMTP took the mail.
  const imap = client(credentials.loginName, credentials.password);
  imap.on('error', () => {});
  const imapReady = imap.connect().then(
    () => imap,
    () => null,
  );
  const closeImap = () => imapReady.then((open) => open && open.logout().catch(() => open.close()));

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: credentials.address, pass: credentials.password },
    connectionTimeout: 20_000,
  });
  try {
    await transport.sendMail({
      envelope: { from: credentials.address, to: [...mail.to, ...mail.cc].map((person) => person.address) },
      raw,
    });
  } catch (error) {
    await closeImap();
    throw toMailError(error, 'expired');
  } finally {
    transport.close();
  }

  // The copy for Verzonden; once more in a new session when iCloud refuses it (busy, too many connections), because
  // PAVE's list of your mail is read from Verzonden.
  const append = async (open: ImapFlow) => {
    const sent = await folderOf(open, '\\Sent', SENT_NAMES, true);
    if (!sent) return 'geen map Verzonden gevonden';
    if (!(await open.append(sent, raw, ['\\Seen']))) return problemOf(open);
    return null;
  };
  const copy = () => session(credentials, append).catch((error: MailError) => error.detail ?? error.code);
  const ready = await imapReady;
  let sentProblem = ready
    ? await append(ready).catch((error: { message?: string }) => error?.message ?? 'onbekend')
    : 'kon niet inloggen bij iCloud';
  await closeImap();
  if (sentProblem) {
    console.error(`[email] Copy to Verzonden failed, trying again: ${sentProblem}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    sentProblem = await copy();
    if (sentProblem) console.error(`[email] Copy to Verzonden failed again: ${sentProblem}`);
  }
  return { messageId, sentProblem };
}

/**
 * Waits at most `ms` for new mail in the inbox, with IMAP IDLE (iOS ICloudMailbox.waitForNewMail): answers the moment
 * iCloud has it. `since` is the inbox's UIDNEXT from the last answer, so mail that came in between two waits is not
 * missed. Short, because a request on the host may not run much longer than ten seconds: the browser asks again.
 */
export function waitForMail(credentials: MailCredentials, since: number | null, ms: number) {
  return session(credentials, async (imap) => {
    const lock = await imap.getMailboxLock(INBOX, { readOnly: true });
    try {
      const uidNext = imap.mailbox ? imap.mailbox.uidNext : 0;
      if (since !== null && uidNext > since) return { uidNext, arrived: true };
      const arrived = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), ms);
        imap.once('exists', () => {
          clearTimeout(timer);
          resolve(true);
        });
        imap.idle().catch(() => resolve(false));
      });
      if (!arrived) return { uidNext, arrived };
      const newest = await imap.fetchOne('*', { uid: true }).catch(() => false as const);
      return { uidNext: newest ? newest.uid + 1 : uidNext, arrived };
    } finally {
      lock.release();
    }
  });
}

/**
 * TEMPORARY (server/api/email/debug.get.ts): what iCloud shows of Verzonden, to find why sent
 * mail is missing there. With `append` it also puts one test message in Verzonden and says whether that worked.
 */
export function debugMailbox(credentials: MailCredentials, append: boolean) {
  return session(credentials, async (imap) => {
    const folders = await imap.list();
    const sent = await folderOf(imap, '\\Sent', SENT_NAMES, false);
    let appendResult: unknown = 'not tried (add ?append=1)';
    if (append && sent) {
      const raw = Buffer.from(
        `From: ${credentials.address}\r\nTo: ${credentials.address}\r\nSubject: PAVE test copy ${new Date().toISOString()}\r\n` +
          `Date: ${new Date().toUTCString()}\r\nMessage-ID: <pave-test-${Date.now()}@pave.local>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nTest.\r\n`,
      );
      appendResult = await imap.append(sent, raw, ['\\Seen']).then(
        (result) => ({ ok: true, result }),
        (error: { message?: string; responseText?: string; responseStatus?: string }) => ({
          ok: false,
          message: error?.message,
          responseStatus: error?.responseStatus,
          responseText: error?.responseText,
        }),
      );
    }
    // Junk too: PAVE does not read it, and iCloud puts a first mail from a new sender (a Gmail) there.
    const junk = findFolder(folders, '\\Junk', ['Junk', 'Ongewenst', 'Spam']);
    const newest: Record<string, unknown[]> = {};
    for (const folder of [INBOX, sent, junk].filter((name): name is string => Boolean(name))) {
      const lock = await imap.getMailboxLock(folder, { readOnly: true });
      try {
        const count = imap.mailbox ? imap.mailbox.exists : 0;
        const rows = count ? await imap.fetchAll(`${Math.max(1, count - 4)}:*`, { uid: true, internalDate: true, envelope: true }) : [];
        newest[folder] = [{ count }, ...rows.map((row) => ({ uid: row.uid, saved: row.internalDate, date: row.envelope?.date, subject: row.envelope?.subject, to: row.envelope?.to?.map((person) => person.address) }))];
      } finally {
        lock.release();
      }
    }
    return {
      account: credentials.address,
      loginName: credentials.loginName,
      folders: folders.map((folder) => ({ path: folder.path, specialUse: folder.specialUse ?? null, source: folder.specialUseSource ?? null })),
      sentFolderPaveUses: sent,
      appendResult,
      newest,
    };
  });
}
