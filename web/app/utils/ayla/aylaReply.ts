import type { AylaBlock, AylaEducation, AylaReply, ChatMessage, MemoryCategory } from '~/types/ayla';

const KNOWN_BLOCK_TYPES = ['vaultSelection', 'vacancies', 'skillSuggestions', 'cv', 'educations', 'sources'];
const MEMORY_CATEGORY_IDS: MemoryCategory[] = [
  'education',
  'work',
  'goals',
  'skills',
  'values',
  'workStyle',
  'interests',
  'personal',
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isKnownBlock(block: unknown): block is AylaBlock {
  if (!isObject(block) || !KNOWN_BLOCK_TYPES.includes(String(block.type))) return false;
  // Cards with a list are only shown when the list is really there.
  return !['educations', 'sources'].includes(String(block.type)) || Array.isArray(block.items);
}

/** An unknown category becomes 'personal', as on the server and iOS. */
export function toMemoryCategory(value: unknown): MemoryCategory {
  const category = MEMORY_CATEGORY_IDS.find((id) => id === value);
  return category ?? 'personal';
}

/** Reads a reply from the server or from ayla_messages.reply; returns null when it is not a reply. */
export function parseReply(value: unknown): AylaReply | null {
  if (!isObject(value) || typeof value.text !== 'string') return null;

  const reply = value as unknown as AylaReply;
  const blocks = Array.isArray(value.blocks) ? value.blocks.filter(isKnownBlock) : [];
  return { ...reply, blocks, usedData: Array.isArray(value.usedData) ? reply.usedData : [] };
}

export function createMessage(role: ChatMessage['role'], text: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    text,
    reply: null,
    createdAt: new Date().toISOString(),
    isWriting: false,
    attachmentNames: [],
  };
}

export function getVacancyBlocks(reply: AylaReply | null) {
  // An older or incomplete reply may come without blocks.
  if (!reply?.blocks) return [];
  return reply.blocks.filter((block) => block.type === 'vacancies');
}

/** Only pages on https open from a card; anything else in a reply is left out. */
function isWebPage(url: unknown): url is string {
  return typeof url === 'string' && url.startsWith('https://');
}

/** The studies and courses Ayla found, each with a name, a school and its own page. */
export function getEducations(reply: AylaReply | null): AylaEducation[] {
  if (!reply?.blocks) return [];
  return reply.blocks
    .flatMap((block) => (block.type === 'educations' ? block.items : []))
    .filter((item) => isObject(item) && typeof item.name === 'string' && typeof item.school === 'string' && isWebPage(item.url));
}

/** The pages a looked-up answer comes from. */
export function getSources(reply: AylaReply | null) {
  if (!reply?.blocks) return [];
  return reply.blocks
    .flatMap((block) => (block.type === 'sources' ? block.items : []))
    .filter((item) => isObject(item) && isWebPage(item.url));
}

/** Ayla's vacancies in one answer: what she found, what she searched for and which data she used; null without any. */
export function latestVacancySearch(reply: AylaReply | null) {
  const block = getVacancyBlocks(reply).find((entry) => entry.items.length > 0);
  if (!block || !reply) return null;
  return { vacancies: block.items, search: block.search ?? null, usedData: reply.usedData ?? [] };
}
