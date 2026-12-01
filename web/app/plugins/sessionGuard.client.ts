// Keeps a signed-out user out. When the session has ended somewhere else (a new password, signing out in another
// tab), an open page would otherwise keep half working until its token runs out. This checks the session with the
// server when the page comes back into view and now and then while moving around, and goes to the login screen as
// soon as the session is gone. Ended by the server (a new password, signed out from another device): the page that says
// so (iOS SessionEndedView). Signed out yourself in another tab: the login screen.
const LOGIN_PATH = '/login';
const PUBLIC_PATHS = [LOGIN_PATH, SESSION_ENDED_PATH, '/forgot-password', '/confirm', '/password-updated', '/set-password'];
const CHECK_EVERY_MS = 30_000;
// A little less than the timer, or the timer's own check counts as too soon after the last one and every other is skipped.
const CHECK_AGAIN_AFTER_MS = CHECK_EVERY_MS - 2_000;
// The server says the session no longer exists (401/403), as opposed to "no connection".
const SESSION_GONE_STATUSES = [401, 403];

export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const router = useRouter();
  let lastCheck = 0;
  let isChecking = false;

  function isPublicPath() {
    return PUBLIC_PATHS.includes(router.currentRoute.value.path);
  }

  async function leave() {
    // First the page, so the sign-out below does not send this tab to the login screen.
    if (!isPublicPath()) await navigateTo(SESSION_ENDED_PATH);
    // Local only: the session is already gone on the server; this clears what the browser still holds.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }

  async function check() {
    if (isChecking || isPublicPath() || Date.now() - lastCheck < CHECK_AGAIN_AFTER_MS) return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    isChecking = true;
    lastCheck = Date.now();
    const { error } = await supabase.auth.getUser();
    isChecking = false;
    if (error && SESSION_GONE_STATUSES.includes(error.status ?? 0)) await leave();
  }

  // Signing out in another tab of this browser arrives here at once, and so does a session the server no longer knows
  // (the library signs out by itself when it finds out). Only your own sign-out goes straight to the login screen.
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && !isPublicPath()) navigateTo(wasOwnSignOut() ? LOGIN_PATH : SESSION_ENDED_PATH);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.addEventListener('focus', check);
  router.afterEach(() => {
    check();
  });
  setInterval(check, CHECK_EVERY_MS);
});
