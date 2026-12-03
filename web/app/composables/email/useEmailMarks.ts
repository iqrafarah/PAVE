import type { EmailAddress, EmailThread, EmailTrashedMessage } from '#shared/types/email';

// Vastgezet, gedempt and vergrendeld (iOS EmailModel's pins, muting and locks) and "Recent verwijderd" (EmailDeletedStore).
// The first three follow the account in account_state (mail/pinned, mail/muted, mail/locked; docs/supabase-account-state.md),
// the same rows the iPhone writes, so a pin on the phone is a pin here. Until that table exists they stay in this
// browser. "Recent verwijderd" stays in this browser, as it stays on the iPhone.

/** As many as fit in the grid at the top (iOS EmailModel.maxPinned). */
export const EMAIL_MAX_PINNED = 9;
/** A week, as for meldingen. */
const RESTORABLE_MS = 7 * 86_400_000;
const KEYS = {
  pinned: 'pave-email-pinned',
  muted: 'pave-email-muted',
  locked: 'pave-email-locked',
  otherAddresses: 'pave-email-other-addresses',
  deleted: 'pave-email-deleted',
} as const;
/** As on iOS (EmailModel.maxOtherAddresses). */
export const EMAIL_MAX_OTHER_ADDRESSES = 5;

/** A conversation you deleted, for "Recent verwijderd": enough to show it and to put it back for a week. */
export interface EmailDeletedThread {
  id: string;
  subject: string;
  people: EmailAddress[];
  date: string;
  deletedAt: string;
  messages: EmailTrashedMessage[];
}

interface MarksState {
  isLoaded: boolean;
  pinned: string[];
  muted: string[];
  locked: string[];
  /** Your other addresses that forward to iCloud (a Gmail, an Outlook): mail to them shows, replies leave them out. */
  otherAddresses: string[];
  deleted: EmailDeletedThread[];
}

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked: the choice holds until the page is closed.
  }
}

/**
 * A conversation's id is that of its first message and moves on when an older message turns up, so a mark is found by
 * any of its messages' ids (iOS EmailThreadMarks).
 */
export function threadKeys(thread: EmailThread) {
  return [
    thread.id,
    ...thread.messages.flatMap((message) => (message.messageId ? [`icloud:${message.messageId.replace(/^[<>\s]+|[<>\s]+$/g, '').toLowerCase()}`] : [])),
  ];
}

function has(ids: string[], thread: EmailThread) {
  return ids.length > 0 && threadKeys(thread).some((key) => ids.includes(key));
}

function without(ids: string[], thread: EmailThread) {
  const keys = threadKeys(thread);
  return ids.filter((id) => !keys.includes(id));
}

const SYNCED = ['pinned', 'muted', 'locked', 'otherAddresses'] as const;
type Synced = (typeof SYNCED)[number];

export function useEmailMarks() {
  const supabase = useUntypedSupabase();
  const state = useState<MarksState>('pave-email-marks', () => ({ isLoaded: false, pinned: [], muted: [], locked: [], otherAddresses: [], deleted: [] }));
  /** False once account_state turned out to be missing: then only this browser keeps them. */
  const isSynced = useState('pave-email-marks-synced', () => true);

  /** The account's own rows win: they are what the iPhone and other browsers last chose. What only this browser had goes up. */
  async function loadFromAccount() {
    const { data, error } = await supabase.from('account_state').select('key,value').eq('scope', 'mail').in('key', [...SYNCED]);
    if (error) {
      isSynced.value = false;
      return;
    }
    const rows = (data ?? []) as { key: Synced; value: unknown }[];
    for (const kind of SYNCED) {
      const row = rows.find((entry) => entry.key === kind);
      if (row && Array.isArray(row.value)) {
        state.value[kind] = row.value.filter((id): id is string => typeof id === 'string');
        write(KEYS[kind], state.value[kind]);
      } else if (state.value[kind].length) save(kind);
    }
  }

  function save(kind: Synced) {
    if (!isSynced.value) return;
    supabase
      .from('account_state')
      .upsert({ scope: 'mail', key: kind, value: state.value[kind], updated_at: new Date().toISOString() })
      .then(({ error }: { error: unknown }) => {
        if (error) isSynced.value = false;
      });
  }

  function load() {
    if (state.value.isLoaded || import.meta.server) return;
    const limit = Date.now() - RESTORABLE_MS;
    state.value = {
      isLoaded: true,
      pinned: read<string[]>(KEYS.pinned, []),
      muted: read<string[]>(KEYS.muted, []),
      locked: read<string[]>(KEYS.locked, []),
      otherAddresses: read<string[]>(KEYS.otherAddresses, []),
      deleted: read<EmailDeletedThread[]>(KEYS.deleted, []).filter((entry) => new Date(entry.deletedAt).getTime() > limit),
    };
    loadFromAccount();
  }

  function set(kind: Synced, ids: string[]) {
    state.value[kind] = ids;
    write(KEYS[kind], ids);
    save(kind);
  }

  const isPinned = (thread: EmailThread) => has(state.value.pinned, thread);
  const isMuted = (thread: EmailThread) => has(state.value.muted, thread);
  const isLocked = (thread: EmailThread) => has(state.value.locked, thread);

  /** A locked conversation is not pinned: its card would show who it is with. */
  function togglePin(thread: EmailThread, pinnedCount: number) {
    if (isPinned(thread)) set('pinned', without(state.value.pinned, thread));
    else if (pinnedCount < EMAIL_MAX_PINNED && !isLocked(thread)) set('pinned', [...state.value.pinned, thread.id]);
  }

  function toggleMute(thread: EmailThread) {
    set('muted', isMuted(thread) ? without(state.value.muted, thread) : [...state.value.muted, thread.id]);
  }

  function setLocked(thread: EmailThread, isOn: boolean) {
    set('locked', isOn ? [...without(state.value.locked, thread), thread.id] : without(state.value.locked, thread));
    if (isOn) set('pinned', without(state.value.pinned, thread));
  }

  /** Why this address cannot be added, or null once it is added. */
  function addOtherAddress(typed: string, icloudAddress: string | null) {
    const address = typed.trim().toLowerCase();
    if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(address)) return EMAIL_OTHER_INVALID;
    if (address === icloudAddress?.toLowerCase()) return EMAIL_OTHER_IS_ICLOUD;
    if (state.value.otherAddresses.includes(address)) return null;
    if (state.value.otherAddresses.length >= EMAIL_MAX_OTHER_ADDRESSES) return EMAIL_OTHER_TOO_MANY;
    set('otherAddresses', [...state.value.otherAddresses, address]);
    return null;
  }

  function removeOtherAddress(address: string) {
    set('otherAddresses', state.value.otherAddresses.filter((entry) => entry !== address));
  }

  function remember(thread: EmailThread) {
    const messages = thread.messages.flatMap((message) => (message.messageId ? [{ messageId: message.messageId, folder: message.ref.folder }] : []));
    if (!messages.length) return;
    const entry: EmailDeletedThread = {
      id: thread.id,
      subject: threadSubject(thread),
      people: participants(thread),
      date: thread.messages.at(-1)?.date ?? new Date().toISOString(),
      deletedAt: new Date().toISOString(),
      messages,
    };
    state.value.deleted = [entry, ...state.value.deleted.filter((item) => item.id !== thread.id)];
    write(KEYS.deleted, state.value.deleted);
  }

  function forget(id: string) {
    state.value.deleted = state.value.deleted.filter((item) => item.id !== id);
    write(KEYS.deleted, state.value.deleted);
  }

  /** Whole days left to put it back, at least 1 while it still can. */
  function daysLeftOf(entry: EmailDeletedThread, now = Date.now()) {
    return Math.max(1, Math.ceil((new Date(entry.deletedAt).getTime() + RESTORABLE_MS - now) / 86_400_000));
  }

  return { state, load, isPinned, isMuted, isLocked, togglePin, toggleMute, setLocked, addOtherAddress, removeOtherAddress, remember, forget, daysLeftOf };
}
