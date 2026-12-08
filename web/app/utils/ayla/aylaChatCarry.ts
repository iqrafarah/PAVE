import type { RouteLocationRaw } from 'vue-router';

interface OpenRoute {
  path: string;
  query: Record<string, unknown>;
}

interface TitledItem {
  id: string;
  title: string;
  organisationName?: string | null;
}

// The pages Ayla's chat sits on (useScreenChat): the open chat goes along to them in ?chat=<id>.
const CHAT_CARRYING_PATHS = ['/kluis', '/vacatures', '/plan', '/berichten', '/profiel', '/meldingen', '/instellingen', '/sollicitaties'];
const CHAT_PAGE = /^\/ayla\/(?!geheugen$)([^/]+)$/;
const OPENS = /\b(open|opent|openen|toon|tonen|bekijk|bekijken)\b|\blaat\b.*\bzien\b|^\s*(ga |breng me )?naar\b/i;
// A question longer than this is about more than opening one thing.
const MAX_OPEN_QUESTION = 80;
const EVIDENCE_WORDS = new Set(['bewijs', 'bewijsstuk', 'kluis', 'item', 'open', 'openen']);
const SMALL_WORDS = new Set(['bij', 'van', 'voor', 'in', 'op', 'de', 'het', 'een', 'en', 'mijn', 'over', 'met', 'je', 'kun', 'wil']);

/** The chat that is open on this page: the chat page itself, or the chat beside a page such as the vault. */
export function openChatIdOf(route: OpenRoute): string | null {
  const onChatPage = CHAT_PAGE.exec(route.path)?.[1];
  if (onChatPage) return decodeURIComponent(onChatPage);
  return typeof route.query.chat === 'string' && route.query.chat ? route.query.chat : null;
}

/** Whether Ayla's own screens are open (the start screen or a chat), where her cards show. */
export function isOnAylaScreen(path: string) {
  return path === '/' || CHAT_PAGE.test(path);
}

/**
 * Where a place in the menu leads while a chat is open: the chat goes along, so you keep working in it on every page.
 * Ayla leads to that chat; from the chat itself it leads to the start screen, for a new one.
 */
export function placeWithChat(path: string, route: OpenRoute, chatId: string | null = openChatIdOf(route)): RouteLocationRaw {
  if (!chatId) return path;
  if (path === '/') return CHAT_PAGE.test(route.path) ? '/' : `/ayla/${encodeURIComponent(chatId)}`;
  return CHAT_CARRYING_PATHS.includes(path) ? { path, query: { chat: chatId } } : path;
}

/** The vault with one piece of evidence open, and the chat still beside it. */
export function evidencePage(itemId: string, chatId: string | null): RouteLocationRaw {
  return { path: '/kluis', query: { item: itemId, ...(chatId ? { chat: chatId } : {}) } };
}

function plainWords(text: string) {
  return text
    .toLocaleLowerCase('nl')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((word) => word.length >= 2 && !SMALL_WORDS.has(word));
}

const THIS = /^(?:(?:dit|deze|die|dat|het|de|hier|hem|huidige|open|geopende|het open) ?)+(?:bewijs|bewijsstuk|item|map|plan)?$/i;

/** "dit", "deze map", "het open bewijs": what is open on the page, instead of a name. */
export function meansOnScreen(name: string | null | undefined) {
  return Boolean(name) && THIS.test(name!.trim());
}

/** A short question that asks to open or show something. */
export function asksToOpen(text: string) {
  return text.trim().length <= MAX_OPEN_QUESTION && OPENS.test(text);
}

/**
 * The piece of evidence "open mijn stage bij PLUS" names, by the words of its title and organisation. Null when the
 * question opens nothing, names no evidence, or fits two pieces equally well.
 */
export function itemAskedFor<T extends TitledItem>(text: string, items: T[]): T | null {
  if (!asksToOpen(text)) return null;
  const asked = new Set(plainWords(text).filter((word) => !EVIDENCE_WORDS.has(word)));
  if (!asked.size) return null;
  const scored = items
    .map((item) => {
      const words = [...new Set(plainWords(`${item.title} ${item.organisationName ?? ''}`))];
      const found = words.filter((word) => asked.has(word));
      return { item, score: found.length, isClear: found.length >= 2 || found.some((word) => word.length >= 4) };
    })
    .filter((entry) => entry.isClear);
  const best = Math.max(0, ...scored.map((entry) => entry.score));
  const closest = scored.filter((entry) => entry.score === best);
  return closest.length === 1 ? closest[0]!.item : null;
}
