import { asEmailError, credentialsOf } from '../../utils/email/account';
import { debugMailbox } from '../../utils/email/mailbox';

// TEMPORARY, to see why sent mail is missing from Verzonden: shows the signed-in learner only their own mailbox (their
// own Supabase session decides, as in every e-mail route). Remove when that is fixed.
export default defineEventHandler(async (event) => {
  try {
    return await debugMailbox(await credentialsOf(event), getQuery(event).append === '1');
  } catch (error) {
    throw asEmailError(error);
  }
});
