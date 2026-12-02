import type { EmailTrashedMessage } from '#shared/types/email';
import { asEmailError, credentialsOf, emailError } from '../../utils/email/account';
import { restore } from '../../utils/email/mailbox';

// "Recent verwijderd" › Zet terug (iOS EmailModel.restore): the messages of a deleted conversation out of the bin, back to
// the folder each came from.
const MAX_MESSAGES = 500;

function isTrashed(value: unknown): value is EmailTrashedMessage {
  const item = value as EmailTrashedMessage;
  return (
    typeof item?.messageId === 'string' && item.messageId.length > 0 && item.messageId.length < 1000 &&
    typeof item.folder === 'string' && item.folder.length > 0 && item.folder.length < 200
  );
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<{ messages?: unknown }>(event);
    const messages = Array.isArray(body?.messages) ? body.messages : null;
    if (!messages || !messages.length || messages.length > MAX_MESSAGES || !messages.every(isTrashed)) throw emailError('invalid');
    await restore(await credentialsOf(event), messages);
    return { ok: true };
  } catch (error) {
    throw asEmailError(error);
  }
});
