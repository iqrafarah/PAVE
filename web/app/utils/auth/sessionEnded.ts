// The session ended elsewhere (iOS SessionEndedView; docs/ui-teksten.md).
export const SESSION_ENDED_PATH = '/uitgelogd';
export const SESSION_ENDED_EYEBROW = 'Uitgelogd';
export const SESSION_ENDED_TITLE = 'Log opnieuw in';
export const SESSION_ENDED_MESSAGE = 'Je bent op dit apparaat uitgelogd. Dat gebeurt bijvoorbeeld als je wachtwoord is gewijzigd.';
export const SESSION_ENDED_NOT_YOU_TITLE = 'Was jij dit niet?';
export const SESSION_ENDED_NOT_YOU_MESSAGE =
  "Kies bij het inloggen 'Wachtwoord vergeten?' en stel een nieuw wachtwoord in. Zo kan alleen jij nog bij je account.";
export const SESSION_ENDED_SIGN_IN = 'Opnieuw inloggen';

// Signing out yourself reaches every tab of this browser as "signed out", just like a session that ended elsewhere.
// The tab that signs out leaves a mark first, so the other tabs go to the login screen instead of the page above.
const OWN_SIGN_OUT_KEY = 'pave-own-sign-out';
const OWN_SIGN_OUT_MS = 15_000;

export function markOwnSignOut() {
  try {
    localStorage.setItem(OWN_SIGN_OUT_KEY, String(Date.now()));
  } catch {
    // Storage is blocked: the other tabs then show the page for a session that ended.
  }
}

export function wasOwnSignOut() {
  try {
    return Date.now() - Number(localStorage.getItem(OWN_SIGN_OUT_KEY)) < OWN_SIGN_OUT_MS;
  } catch {
    return false;
  }
}
