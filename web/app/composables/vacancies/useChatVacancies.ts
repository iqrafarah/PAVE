import type { Vacancy } from '~/types/ayla';

/** The newest search in the chat that is open: what Ayla found, what she searched for, and the vacancy you opened. */
export function useChatVacancies() {
  const conversation = useAylaConversation();
  const { openId } = useOpenVacancy();

  const latest = computed(() => {
    const messages = conversation.state.value.messages;
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const found = latestVacancySearch(messages[index]?.reply ?? null);
      // Still current while no later answer of hers shows something of its own (cards, a plan, a page).
      if (found) return { ...found, isNewest: !messages.slice(index + 1).some((message) => (message.reply?.blocks?.length ?? 0) > 0 || Boolean(message.reply?.navigation)) };
    }
    return null;
  });
  const vacancies = computed<Vacancy[]>(() => latest.value?.vacancies ?? []);
  const opened = computed(() => vacancies.value.find((vacancy) => vacancy.id === openId.value) ?? null);

  return { latest, vacancies, opened };
}
