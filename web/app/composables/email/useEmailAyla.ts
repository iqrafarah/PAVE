import type { EmailThread } from '#shared/types/email';
import type { EmailAylaTask } from '~/utils/email/emailChat';

// Ayla helps with a mail (iOS EmailAylaHelper): a short summary, or a reply that lands in the reply field to change. The
// text only goes to her after a yes, once per browser, and the chat the server makes for it is deleted right after, so
// it never shows among your chats.
const ALLOWED_KEY = 'pave-email-ayla-allowed';

export function useEmailAyla() {
  const ayla = useAyla();
  const email = useEmail();
  const supabase = useUntypedSupabase();
  const isAllowed = useState('pave-email-ayla-allowed', () => false);

  function loadConsent() {
    try {
      isAllowed.value = localStorage.getItem(ALLOWED_KEY) === '1';
    } catch {
      isAllowed.value = false;
    }
  }

  function allow() {
    isAllowed.value = true;
    try {
      localStorage.setItem(ALLOWED_KEY, '1');
    } catch {
      // Storage is blocked: she asks again next time.
    }
  }

  async function run(task: EmailAylaTask, thread: EmailThread, wish = ''): Promise<{ text: string | null; error: string | null }> {
    const { error: loadError } = await email.loadBodies(thread);
    if (loadError) return { text: null, error: loadError };
    const material = aylaMaterial(thread, email.state.value.bodies);
    if (!material.trim()) return { text: null, error: EMAIL_AYLA_NO_TEXT };

    let conversationId: string | null = null;
    let answer = '';
    const result = await ayla.streamQuestion(
      {
        text: aylaQuestion(task, thread, wish),
        device: 'web',
        input: 'text',
        attachments: [{ name: 'E-mail.txt', text: material }],
      },
      {
        onStart: (id) => (conversationId = id),
        onText: (text) => (answer = text),
        onReply: (reply) => {
          answer = reply.text;
          conversationId = reply.conversationId || conversationId;
        },
      },
      new AbortController().signal,
    );
    if (conversationId) await supabase.from('ayla_conversations').delete().eq('id', conversationId);
    if (result.error) return { text: null, error: EMAIL_AYLA_FAILED };
    const text = answer.trim();
    return text ? { text, error: null } : { text: null, error: EMAIL_AYLA_NO_ANSWER };
  }

  return { isAllowed, loadConsent, allow, run };
}
