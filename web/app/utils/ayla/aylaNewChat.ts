import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router';

const SCREEN_CHAT_PAGES = ['/kluis', '/plan', '/profiel', '/vacatures'];

/** A page Ayla's chat sits on (Kluis, Plan, Profiel, Vacatures): the open chat is in ?chat=, beside the page. */
export function isOnScreenChat(route: RouteLocationNormalizedLoaded) {
  return SCREEN_CHAT_PAGES.some((path) => route.path === path || route.path.startsWith(`${path}/`));
}

/**
 * Where a new chat starts: on a page with Ayla's chat it stays there, with what else is open (a folder, a plan) but
 * without the chat (?chat=); everywhere else on the start screen.
 */
export function newChatPath(route: RouteLocationNormalizedLoaded): RouteLocationRaw {
  if (!isOnScreenChat(route)) return '/';
  const query = { ...route.query };
  delete query.chat;
  return { path: route.path, query };
}
