import type { EmailOverview } from '#shared/types/email';
import { serverSupabaseUser } from '#supabase/server';
import { asEmailError, connectedAccount, credentialsOf } from '../../utils/email/account';
import { recentMessages } from '../../utils/email/mailbox';
import { isConversation, knownPeople, threadsOf, withoutDuplicates } from '../../utils/email/threading';

// Berichten: the connected account and its conversations, only with people you wrote to or mail to you, without
// newsletters and automatic mail (iOS EmailModel.visibleThreads). Headers only; the text comes when a conversation opens.
// "You" is the iCloud address, the address you sign in to PAVE with, and every address that forwards to iCloud, which
// the mail itself tells (forwardingAddresses): nothing to set up for that. The browser keeps those it learned
// (?others=a@gmail.com), since the mail that showed them drops out of the newest hundred in time.
function storedAddresses(value: unknown) {
  const list = typeof value === 'string' ? value.split(',') : [];
  return list.map((entry) => entry.trim().toLowerCase()).filter((entry) => /^[^@\s<>,]+@[^@\s<>,]+\.[^@\s<>,]+$/.test(entry)).slice(0, 10);
}

export default defineEventHandler(async (event): Promise<EmailOverview> => {
  try {
    const row = await connectedAccount(event);
    if (!row) return { account: null, threads: [], people: [], myAddresses: [] };
    const credentials = await credentialsOf(event);
    const { messages: all, forwarding } = await recentMessages(credentials);
    const messages = withoutDuplicates(all);
    const icloud = credentials.address.toLowerCase();
    const login = (await serverSupabaseUser(event))?.email?.toLowerCase();
    const stored = storedAddresses(getQuery(event).others);
    const others = new Set([...stored, ...forwarding, ...(login ? [login] : [])].filter((address) => address !== icloud));
    const people = knownPeople(messages, credentials.address).filter((person) => !others.has(person.address.toLowerCase()));
    const known = new Set(people.map((person) => person.address));
    const mine = new Set([...others, icloud]);
    const threads = threadsOf(messages).filter((thread) => isConversation(thread, known, mine));
    return { account: { address: row.address }, threads, people, myAddresses: [...others] };
  } catch (error) {
    throw asEmailError(error);
  }
});
