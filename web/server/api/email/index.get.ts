import type { EmailOverview } from '#shared/types/email';
import { asEmailError, connectedAccount, credentialsOf } from '../../utils/email/account';
import { recentMessages } from '../../utils/email/mailbox';
import { isConversation, knownPeople, threadsOf } from '../../utils/email/threading';

// Meldingen › e-mail: the connected account and its conversations, only with people you wrote to, without newsletters
// and automatic mail (iOS EmailModel.visibleThreads). Headers only; the text comes when a conversation opens.
/** Your other addresses that forward to iCloud (?others=a@gmail.com,b@outlook.com), as the browser keeps them. */
function otherAddresses(value: unknown) {
  const list = typeof value === 'string' ? value.split(',') : [];
  return new Set(list.map((entry) => entry.trim().toLowerCase()).filter((entry) => /^[^@\s<>,]+@[^@\s<>,]+\.[^@\s<>,]+$/.test(entry)).slice(0, 5));
}

export default defineEventHandler(async (event): Promise<EmailOverview> => {
  try {
    const others = otherAddresses(getQuery(event).others);
    const row = await connectedAccount(event);
    if (!row) return { account: null, threads: [], people: [] };
    const credentials = await credentialsOf(event);
    const messages = await recentMessages(credentials);
    const people = knownPeople(messages, credentials.address).filter((person) => !others.has(person.address.toLowerCase()));
    const known = new Set(people.map((person) => person.address));
    const mine = new Set([...others, credentials.address.toLowerCase()]);
    const threads = threadsOf(messages).filter((thread) => isConversation(thread, known, mine));
    return { account: { address: row.address }, threads, people };
  } catch (error) {
    throw asEmailError(error);
  }
});
