// Selecting several chats in the chat list to pin or delete them in one go (iOS AylaChatList "Selecteren").
export const AYLA_SELECT = 'Selecteren';
export const AYLA_SELECT_HINT = 'Kies de chats die je wilt vastzetten of verwijderen.';
export const AYLA_SELECT_COUNT = (count: number) => (count === 1 ? '1 chat gekozen' : `${count} chats gekozen`);
export const AYLA_SELECT_DONE = 'Klaar';
export const AYLA_SELECT_CHAT = (title: string) => `${title} selecteren`;
export const AYLA_SELECT_DELETE = (count: number) => (count > 1 ? `Verwijder ${count}` : 'Verwijderen');
export const AYLA_SELECT_DELETE_QUESTION = (count: number) => `${count} chats verwijderen?`;
export const AYLA_SELECT_DELETE_MESSAGE = (count: number) => `De ${count} gekozen chats worden voor altijd verwijderd. Dit kan niet terug.`;
export const AYLA_SELECT_DELETE_FAILED = 'Niet alle chats konden worden verwijderd. Probeer het opnieuw.';
export const AYLA_SELECT_BAR_LABEL = 'Gekozen chats';
