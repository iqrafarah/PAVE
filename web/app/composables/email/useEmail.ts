import type { EmailAccount, EmailAddress, EmailAttachmentRef, EmailMessage, EmailMessageBody, EmailOverview, EmailRef, EmailThread } from '#shared/types/email';
import type { EmailDeletedThread } from './useEmailMarks';

// The connected mailbox and its conversations, for Berichten (iOS EmailModel). The web server logs in at iCloud for
// the learner (server/api/email); the mail itself is only kept in this tab, nothing of it is stored.

/**
 * A full look now and then besides listening (mail sent from Mail on the Mac, read elsewhere): new mail itself comes
 * the moment iCloud has it, through /api/email/wait (iOS waits with IMAP IDLE the same way).
 */
const REFRESH_MS = 2 * 60 * 1000;
/** After a failed wait (offline, iCloud busy): try again after this. */
const RETRY_MS = 5000;

function normalizedId(id: string | null | undefined) {
  return id?.replace(/^<|>$/g, '').toLowerCase() ?? null;
}

/** How long "Ongedaan maken" stays before a deleted conversation really goes to the bin. */
export const EMAIL_UNDO_MS = 5000;

type EmailStatus = 'idle' | 'loading' | 'ready' | 'failed';

interface EmailState {
  status: EmailStatus;
  /** False when this server has no e-mail set up (no key): then Berichten does not offer it. */
  isAvailable: boolean;
  account: EmailAccount | null;
  threads: EmailThread[];
  people: EmailAddress[];
  /** Your addresses besides iCloud (EmailOverview.myAddresses): a reply never goes back to them. */
  myAddresses: string[];
  problem: string | null;
  /** Text and files of opened messages, by message id, so a refresh does not throw them away. */
  bodies: Record<string, EmailMessageBody>;
  /** Conversations just deleted, hidden while "Ongedaan maken" is on screen. */
  hiddenIds: string[];
}

let refreshTimer: ReturnType<typeof setInterval> | undefined;
/** Bumped by stop(), so a listen loop of an earlier start ends. */
let listenRound = 0;
let isListening = false;
let loading: Promise<void> | null = null;
const deleteTimers = new Map<string, ReturnType<typeof setTimeout>>();

function refsOf(messages: EmailMessage[]): EmailRef[] {
  return messages.map((message) => message.ref);
}

/**
 * With the hidden copies of each message (the same mail back in the inbox), so deleting or reading takes those too.
 * Only what the mailbox has: a message you just sent that Verzonden has not shown yet (UID 0) lives only here, and one
 * such ref made the server refuse the whole request.
 */
function refsWithCopies(messages: EmailMessage[]): EmailRef[] {
  return messages.flatMap((message) => [message.ref, ...(message.copies ?? [])]).filter((ref) => ref.folder && ref.uid > 0);
}

/** Why deleting failed, with what iCloud said, so a refused delete never looks like a done one. */
function deleteProblem(error: unknown) {
  const detail = (error as { data?: { data?: { detail?: string | null } } })?.data?.data?.detail;
  const message = emailErrorMessage(error, EMAIL_DELETE_FAILED);
  return detail ? `${message} (${detail})` : message;
}

/** Conversations deleted but still in their "Ongedaan maken" seconds, with what goes to the bin. */
const pendingDeletes = new Map<string, { thread: EmailThread; refs: EmailRef[] }>();
/** Conversations just moved to the bin, by when: a list read that started before still has them, and must not bring them back. */
const justDeleted = new Map<string, number>();
const JUST_DELETED_MS = 2 * 60 * 1000;

function markDeleted(threadId: string) {
  justDeleted.set(threadId, Date.now());
}

function isJustDeleted(threadId: string) {
  const at = justDeleted.get(threadId);
  if (at === undefined) return false;
  if (Date.now() - at < JUST_DELETED_MS) return true;
  justDeleted.delete(threadId);
  return false;
}

export function useEmail() {
  const state = useState<EmailState>('pave-email', () => ({
    status: 'idle',
    isAvailable: true,
    account: null,
    threads: [],
    people: [],
    myAddresses: [],
    problem: null,
    bodies: {},
    hiddenIds: [],
  }));

  const marks = useEmailMarks();
  const threads = computed(() => state.value.threads.filter((thread) => !state.value.hiddenIds.includes(thread.id)));
  const unreadCount = computed(() => threads.value.filter(isThreadUnread).length);
  const hasAccount = computed(() => state.value.account !== null);

  function threadById(id: string) {
    return threads.value.find((thread) => thread.id === id) ?? null;
  }

  /**
   * What you sent that the mailbox does not show yet (still sending, or not in Verzonden yet) stays in its conversation
   * when the list is read again, until the copy in Verzonden is there (iOS EmailModel.pendingMessages).
   */
  function withLocalMessages(fresh: EmailThread[], before: EmailThread[]) {
    const serverMessages = new Map(fresh.flatMap((thread) => thread.messages).filter((message) => message.messageId).map((message) => [normalizedId(message.messageId), message]));
    const onServer = new Set(serverMessages.keys());
    // The copy in Verzonden takes the place of your bubble with its text and files at once: otherwise it shows as an
    // empty, loading bubble for the seconds it takes to fetch them, as if the message vanished.
    const bodies = { ...state.value.bodies };
    let tookOver = false;
    for (const message of before.flatMap((thread) => thread.messages)) {
      const copy = message.id.startsWith('local:') ? serverMessages.get(normalizedId(message.messageId)) : undefined;
      const body = state.value.bodies[message.id];
      if (copy && body && !bodies[copy.id]) {
        bodies[copy.id] = { ...body, id: copy.id };
        tookOver = true;
      }
    }
    if (tookOver) state.value.bodies = bodies;
    const result = [...fresh];
    for (const thread of before) {
      const local = thread.messages.filter((message) => message.id.startsWith('local:') && !onServer.has(normalizedId(message.messageId)));
      if (!local.length) continue;
      const index = result.findIndex((entry) => entry.id === thread.id);
      if (index >= 0) result[index] = { ...result[index]!, messages: [...result[index]!.messages, ...local] };
      else if (local.length === thread.messages.length) result.unshift({ ...thread, messages: local });
    }
    return result;
  }

  async function fetchOverview() {
    try {
      marks.load();
      const others = marks.state.value.otherAddresses;
      const overview = await $fetch<EmailOverview>('/api/email', { query: others.length ? { others: others.join(',') } : {} });
      state.value.account = overview.account;
      state.value.threads = withLocalMessages(
        overview.threads
          .filter((thread) => !isJustDeleted(thread.id))
          .map((thread) => ({ ...thread, messages: thread.messages.filter((message) => !isJustDeleted(message.id)) }))
          .filter((thread) => thread.messages.length > 0),
        state.value.threads,
      );
      state.value.people = overview.people;
      state.value.myAddresses = overview.myAddresses;
      // Kept for the account (and the iPhone), so they still count once that mail is no longer among the newest.
      marks.learnAddresses(overview.myAddresses);
      state.value.problem = null;
      state.value.isAvailable = true;
      state.value.status = 'ready';
    } catch (error) {
      // Without the table or the key (not set up yet) e-mail simply is not there.
      const code = emailErrorCode(error);
      if (code === 'not_configured' || code === 'not_signed_in') {
        state.value.isAvailable = code !== 'not_configured';
        state.value.account = null;
        state.value.threads = [];
        state.value.status = 'ready';
        return;
      }
      state.value.problem = emailErrorMessage(error, EMAIL_ERRORS.network);
      state.value.status = state.value.status === 'ready' ? 'ready' : 'failed';
    }
  }

  /** One load at a time: a refresh that comes while one is running waits for that one. */
  function load() {
    if (!loading) {
      if (state.value.status !== 'ready') state.value.status = 'loading';
      loading = fetchOverview().finally(() => (loading = null));
    }
    return loading;
  }

  /**
   * Reads the list again also when a read is running already: that one may have started before the new mail came, and
   * then the mail would only show at the next look, minutes later (iOS EmailModel.refreshAfterChange).
   */
  async function loadAgain() {
    while (loading) await loading.catch(() => {});
    return load();
  }

  async function connect(address: string, password: string) {
    try {
      state.value.account = await $fetch<EmailAccount>('/api/email/account', { method: 'POST', body: { address, password } });
      await load();
      listen();
      return { error: null };
    } catch (error) {
      return { error: emailErrorMessage(error, EMAIL_ERRORS.server) };
    }
  }

  async function disconnect() {
    try {
      await $fetch('/api/email/account', { method: 'DELETE' });
      state.value.account = null;
      state.value.threads = [];
      state.value.people = [];
      state.value.myAddresses = [];
      state.value.bodies = {};
      state.value.problem = null;
      return { error: null };
    } catch (error) {
      return { error: emailErrorMessage(error, EMAIL_ERRORS.server) };
    }
  }

  /** The text and files of a conversation's messages that are not here yet. */
  async function loadBodies(thread: EmailThread) {
    const missing = thread.messages.filter((message) => !state.value.bodies[message.id]);
    if (!missing.length) return { error: null };
    try {
      const bodies = await $fetch<EmailMessageBody[]>('/api/email/messages', { method: 'POST', body: { refs: refsOf(missing) } });
      const next = { ...state.value.bodies };
      for (const body of bodies) next[body.id] = body;
      state.value.bodies = next;
      return { error: null };
    } catch (error) {
      return { error: emailErrorMessage(error, EMAIL_ERRORS.network) };
    }
  }

  function setRead(threadId: string) {
    state.value.threads = state.value.threads.map((thread) =>
      thread.id === threadId ? { ...thread, messages: thread.messages.map((message) => ({ ...message, isRead: true })) } : thread,
    );
  }

  /** Read here at once, and in the mailbox too, so Mail on the Mac agrees. */
  async function markRead(threadId: string) {
    const thread = threadById(threadId);
    const unread = thread?.messages.filter((message) => !message.isRead) ?? [];
    if (!unread.length) return;
    setRead(threadId);
    await $fetch('/api/email/read', { method: 'POST', body: { refs: refsWithCopies(unread) } }).catch(() => load());
  }

  /** Hides the conversation at once and moves it to the bin once "Ongedaan maken" is gone. */
  function deleteThread(threadId: string, onFailed: (message: string) => void) {
    const thread = threadById(threadId);
    if (!thread) return;
    state.value.hiddenIds = [...state.value.hiddenIds, threadId];
    clearTimeout(deleteTimers.get(threadId));
    pendingDeletes.set(threadId, { thread, refs: refsWithCopies(thread.messages) });
    window.addEventListener('pagehide', deleteBeforeLeaving);
    deleteTimers.set(
      threadId,
      setTimeout(async () => {
        deleteTimers.delete(threadId);
        const pending = pendingDeletes.get(threadId);
        pendingDeletes.delete(threadId);
        if (!pending) return;
        try {
          if (pending.refs.length) await $fetch('/api/email/trash', { method: 'POST', body: { refs: pending.refs } });
          marks.remember(thread);
          markDeleted(threadId);
          state.value.threads = state.value.threads.filter((entry) => entry.id !== threadId);
        } catch (error) {
          onFailed(deleteProblem(error));
        } finally {
          state.value.hiddenIds = state.value.hiddenIds.filter((id) => id !== threadId);
        }
      }, EMAIL_UNDO_MS),
    );
  }

  /**
   * Refreshing or closing the tab within the "Ongedaan maken" seconds: the delete happens now, not never. A keepalive
   * request still goes out while the page unloads.
   */
  function deleteBeforeLeaving() {
    window.removeEventListener('pagehide', deleteBeforeLeaving);
    for (const [threadId, pending] of pendingDeletes) {
      clearTimeout(deleteTimers.get(threadId));
      deleteTimers.delete(threadId);
      marks.remember(pending.thread);
      if (!pending.refs.length) continue;
      fetch('/api/email/trash', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refs: pending.refs }),
      }).catch(() => {});
    }
    pendingDeletes.clear();
  }

  /** One message to the bin, as "Verwijderen" on a bubble (iOS EmailModel.delete(_:in:)). */
  async function deleteMessage(message: EmailMessage) {
    try {
      const refs = refsWithCopies([message]);
      if (refs.length) await $fetch('/api/email/trash', { method: 'POST', body: { refs } });
      markDeleted(message.id);
      state.value.threads = state.value.threads
        .map((thread) => ({ ...thread, messages: thread.messages.filter((entry) => entry.id !== message.id) }))
        .filter((thread) => thread.messages.length > 0);
      return { error: null };
    } catch (error) {
      return { error: deleteProblem(error) };
    }
  }

  /** "Recent verwijderd" › Zet terug: out of the bin, then the list again. */
  async function restoreThread(entry: EmailDeletedThread) {
    try {
      await $fetch('/api/email/restore', { method: 'POST', body: { messages: entry.messages } });
      marks.forget(entry.id);
      justDeleted.delete(entry.id);
      await loadAgain();
      return { error: null };
    } catch (error) {
      // Emptied from the bin: it cannot come back, so it leaves the list too.
      if (emailErrorCode(error) === 'gone_for_good') marks.forget(entry.id);
      return { error: emailErrorMessage(error, EMAIL_RESTORE_FAILED) };
    }
  }

  /** Every conversation with this person, for their page (iOS EmailModel.threads(with:)). */
  function threadsWith(address: string) {
    const key = address.toLowerCase();
    return threads.value.filter((thread) => participants(thread).some((person) => person.address.toLowerCase() === key));
  }

  function undoDelete(threadId: string) {
    clearTimeout(deleteTimers.get(threadId));
    deleteTimers.delete(threadId);
    pendingDeletes.delete(threadId);
    state.value.hiddenIds = state.value.hiddenIds.filter((id) => id !== threadId);
  }

  /** Your own message as you wrote it, so its text is there without asking the mailbox for it again. */
  function keepBody(messageId: string, text: string) {
    const id = normalizedId(messageId);
    const message = state.value.threads.flatMap((thread) => thread.messages).find((entry) => normalizedId(entry.messageId) === id);
    if (message && !state.value.bodies[message.id]) {
      state.value.bodies = { ...state.value.bodies, [message.id]: { id: message.id, text, html: null, attachments: [] } };
    }
    return message ?? null;
  }

  /**
   * Sends a new message or a reply. A reply shows in its conversation at once, before the server answers; a new
   * conversation opens as soon as the server sent it. The list is read again in the background (the server has put the
   * copy in Verzonden by then). Returns the conversation it ended up in.
   */
  async function send(mail: {
    to: EmailAddress[];
    cc: EmailAddress[];
    subject: string;
    text: string;
    /** What the bubble shows when that differs from `text` (the earlier messages sent along under it). */
    shownText?: string;
    files: File[];
    replyTo: EmailMessage | null;
    /** Files of messages already in the mailbox (forwarding): the server fetches and attaches them. */
    forward?: EmailAttachmentRef[];
  }) {
    const form = new FormData();
    const replyTo = mail.replyTo;
    form.append(
      'mail',
      JSON.stringify({
        to: mail.to,
        cc: mail.cc,
        subject: mail.subject,
        text: mail.text,
        inReplyTo: replyTo?.messageId ?? null,
        references: replyTo ? [...replyTo.references, ...(replyTo.messageId ? [replyTo.messageId] : [])] : [],
        forward: mail.forward ?? [],
      }),
    );
    for (const file of mail.files) form.append('file', file, file.name);
    const shown = mail.shownText ?? mail.text;
    const references = replyTo ? [...replyTo.references, ...(replyTo.messageId ? [replyTo.messageId] : [])] : [];
    const localMessage = (id: string, messageId: string | null): EmailMessage => ({
      id,
      ref: { folder: '', uid: 0 },
      messageId,
      inReplyTo: replyTo?.messageId ?? null,
      references,
      from: { name: null, address: state.value.account?.address ?? '' },
      to: mail.to,
      cc: mail.cc,
      subject: mail.subject,
      date: new Date().toISOString(),
      isRead: true,
      isFromMe: true,
      hasAttachments: mail.files.length > 0,
      isAutomated: false,
    });
    const setThreads = (change: (threads: EmailThread[]) => EmailThread[]) => (state.value.threads = change(state.value.threads));

    // An answer shows in its conversation at once, as in Messages: sending takes a few seconds, and the bubble should
    // not wait for it. When it fails the bubble goes again and the reply field gets its text back.
    const thread = replyTo ? state.value.threads.find((entry) => entry.messages.some((message) => message.id === replyTo.id)) : null;
    const pendingId = `local:sending-${crypto.randomUUID()}`;
    // Your files as the bubble shows them until the copy in Verzonden is there: from this browser, not the mailbox.
    const localFiles = mail.files.map((file, index) => ({
      index,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      localUrl: URL.createObjectURL(file),
    }));
    if (thread && state.value.account) {
      state.value.bodies = { ...state.value.bodies, [pendingId]: { id: pendingId, text: shown, html: null, attachments: localFiles } };
      setThreads((threads) => threads.map((entry) => (entry.id === thread.id ? { ...entry, messages: [...entry.messages, localMessage(pendingId, null)] } : entry)));
    }
    const dropPending = () => setThreads((threads) => threads.map((entry) => ({ ...entry, messages: entry.messages.filter((message) => message.id !== pendingId) })));

    try {
      const sent = await $fetch<{ messageId: string; sentProblem: string | null }>('/api/email/send', { method: 'POST', body: form });
      const localId = `local:${normalizedId(sent.messageId)}`;
      // In the background: the list again, so the copy in Verzonden takes the place of the bubble.
      const settle = async () => {
        await loadAgain();
        // Sent, but without its copy in Verzonden it drops out of the list: say so instead of hiding it.
        if (sent.sentProblem) {
          console.warn('[email] Not in Verzonden:', sent.sentProblem);
          state.value.problem = EMAIL_SENT_NOT_SAVED;
        }
        const message = !replyTo || mail.files.length || mail.forward?.length ? null : keepBody(sent.messageId, shown);
        if (!message) {
          const found = state.value.threads.find((entry) => entry.messages.some((m) => normalizedId(m.messageId) === normalizedId(sent.messageId)));
          if (found) await loadBodies(found);
        }
      };
      state.value.bodies = { ...state.value.bodies, [localId]: { id: localId, text: shown, html: null, attachments: localFiles } };

      if (thread && state.value.account) {
        // The bubble gets its real Message-ID, so the copy in Verzonden replaces it.
        setThreads((threads) =>
          threads.map((entry) => ({
            ...entry,
            messages: entry.messages.map((message) => (message.id === pendingId ? localMessage(localId, sent.messageId) : message)),
          })),
        );
        settle().catch(() => {});
        return { error: null, threadId: thread.id };
      }

      // A new conversation opens at once, under the id it keeps once Verzonden has it (threadsOf: the first Message-ID).
      const threadId = `icloud:${normalizedId(sent.messageId)}`;
      if (state.value.account && !state.value.threads.some((entry) => entry.id === threadId)) {
        setThreads((threads) => [{ id: threadId, messages: [localMessage(localId, sent.messageId)] }, ...threads]);
      }
      settle().catch(() => {});
      return { error: null, threadId };
    } catch (error) {
      dropPending();
      return { error: emailErrorMessage(error, ''), threadId: null };
    }
  }

  function attachmentUrl(message: EmailMessage, index: number) {
    const query = new URLSearchParams({ folder: message.ref.folder, uid: String(message.ref.uid), index: String(index) });
    return `/api/email/attachment?${query}`;
  }

  function refreshWhenVisible() {
    if (document.visibilityState === 'visible' && state.value.account) load();
  }

  function becameVisible() {
    refreshWhenVisible();
    listen();
  }

  /** Asks the server to wait for new mail, again and again while the tab is visible; reads the list when some came. */
  async function listen() {
    if (isListening) return;
    isListening = true;
    const round = listenRound;
    let since: number | null = null;
    try {
      while (round === listenRound && document.visibilityState === 'visible' && state.value.account) {
        try {
          const answer: { uidNext: number; arrived: boolean } = await $fetch('/api/email/wait', { query: since ? { since } : {} });
          since = answer.uidNext || since;
          if (answer.arrived && round === listenRound) await loadAgain();
        } catch {
          await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
        }
      }
    } finally {
      isListening = false;
      // Stopped and started again while this one was still waiting: the new start listens now.
      if (round !== listenRound && refreshTimer) listen();
    }
  }

  /** Keeps the list fresh while signed in, so the bell counts new mail too. */
  function start() {
    if (refreshTimer) return;
    load().then(listen);
    refreshTimer = setInterval(refreshWhenVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', becameVisible);
  }

  function stop() {
    listenRound += 1;
    clearInterval(refreshTimer);
    refreshTimer = undefined;
    document.removeEventListener('visibilitychange', becameVisible);
    state.value = { status: 'idle', isAvailable: true, account: null, threads: [], people: [], myAddresses: [], problem: null, bodies: {}, hiddenIds: [] };
  }

  return {
    state,
    threads,
    unreadCount,
    hasAccount,
    threadById,
    load,
    connect,
    disconnect,
    loadBodies,
    markRead,
    deleteThread,
    deleteMessage,
    restoreThread,
    threadsWith,
    undoDelete,
    send,
    attachmentUrl,
    start,
    stop,
  };
}
