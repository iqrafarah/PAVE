export const MIN_PASSWORD_LENGTH = 12;

const UPPERCASE_LETTER = /\p{Lu}/u;
const LOWERCASE_LETTER = /\p{Ll}/u;
const DIGIT = /\p{N}/u;
// The symbols Supabase accepts for "Lowercase, uppercase letters, digits and symbols" (see docs/auth.md). Any other
// sign, such as € or a space, does not count, so the list and the server agree. iOS: `PasswordRequirement.symbols`.
export const PASSWORD_SYMBOLS = '!@#$%^&*()_+-=[]{};\'\\:"|<>?,./`~';

export interface PasswordRule {
  label: string;
  isMet: boolean;
}

export function getPasswordRules(password: string): PasswordRule[] {
  const hasUpperAndLowercase =
    UPPERCASE_LETTER.test(password) && LOWERCASE_LETTER.test(password);

  return [
    {
      label: `Minimaal ${MIN_PASSWORD_LENGTH} tekens`,
      isMet: password.length >= MIN_PASSWORD_LENGTH,
    },
    { label: 'Hoofdletters en kleine letters', isMet: hasUpperAndLowercase },
    { label: 'Minimaal één cijfer', isMet: DIGIT.test(password) },
    {
      label: 'Minimaal één speciaal teken',
      isMet: [...password].some((character) => PASSWORD_SYMBOLS.includes(character)),
    },
  ];
}

export type PasswordFieldState = 'incomplete' | 'valid';
