import { asEmailError, credentialsOf } from '../../utils/email/account';
import { waitForMail } from '../../utils/email/mailbox';

/** How long one request listens; with logging in it stays under the host's ten seconds. */
const WAIT_MS = 6000;

// Berichten listens for new mail (useEmail): answers as soon as iCloud has some, or after a few seconds without.
export default defineEventHandler(async (event) => {
  try {
    const value = Number(getQuery(event).since);
    const since = Number.isInteger(value) && value > 0 ? value : null;
    return await waitForMail(await credentialsOf(event), since, WAIT_MS);
  } catch (error) {
    throw asEmailError(error);
  }
});
