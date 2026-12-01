import type { Vacancy, VacancySearch, VaultCategory } from '~/types/ayla';

interface FoundVacanciesState {
  vacancies: Vacancy[];
  search: VacancySearch | null;
  usedData: VaultCategory[];
  // The chat Ayla found them in, so a question about one of them goes on there.
  conversationId: string | null;
  status: 'idle' | 'loading' | 'ready' | 'failed';
}

interface MessageRow {
  conversation_id: string;
  reply: unknown;
}

const LOOKS_AT = 8;

/**
 * What Ayla found last, for the Vacatures page: the newest answer with vacancies in any of your chats. iOS reads
 * this from the chat that is open in the app; a browser tab has no open chat after a reload, so the web reads it from
 * ayla_messages. Archived and locked chats are left out.
 */
export function useFoundVacancies() {
  const supabase = useUntypedSupabase();
  const state = useState<FoundVacanciesState>('pave-found-vacancies', () => ({
    vacancies: [],
    search: null,
    usedData: [],
    conversationId: null,
    status: 'idle',
  }));

  async function load() {
    if (state.value.status === 'loading') return;
    if (state.value.status !== 'ready') state.value.status = 'loading';
    const [messages, locked, archived] = await Promise.all([
      supabase
        .from('ayla_messages')
        .select('conversation_id,reply')
        .eq('role', 'ayla')
        .contains('reply', { blocks: [{ type: 'vacancies' }] })
        .order('created_at', { ascending: false })
        .limit(LOOKS_AT),
      supabase.from('ayla_locked_chats').select('conversation_id'),
      supabase.from('ayla_conversations').select('id').not('archived_at', 'is', null),
    ]);
    if (messages.error) {
      state.value.status = 'failed';
      return;
    }
    const hidden = new Set([
      ...((locked.data ?? []) as { conversation_id: string }[]).map((row) => row.conversation_id),
      ...((archived.data ?? []) as { id: string }[]).map((row) => row.id),
    ]);
    const found = ((messages.data ?? []) as MessageRow[])
      .filter((row) => !hidden.has(row.conversation_id))
      .map((row) => ({ row, latest: latestVacancySearch(parseReply(row.reply)) }))
      .find((entry) => entry.latest);
    state.value = {
      vacancies: found?.latest?.vacancies ?? [],
      search: found?.latest?.search ?? null,
      usedData: found?.latest?.usedData ?? [],
      conversationId: found?.row.conversation_id ?? null,
      status: 'ready',
    };
  }

  return { state, load };
}
