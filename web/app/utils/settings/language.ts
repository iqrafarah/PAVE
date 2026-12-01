// The languages of PAVE (iOS PaveLanguage and PaveTranslator; keep them the same). Dutch is the source: every text in
// the code is Dutch, and the other languages translate it with the table of the iOS app (public/i18n, made by
// scripts/translations-from-ios.mjs) plus the texts only the web has (public/i18n/web-*.json).
import { shallowRef } from 'vue';

export type PaveLanguage = 'nl' | 'en' | 'pap';

export interface PaveLanguageInfo {
  id: PaveLanguage;
  /** Each language by its own name, so you can find yours even when you cannot read the one PAVE is in. */
  nativeName: string;
  /** Papiamentu gets Curaçao's flag, whose spelling PAVE uses. */
  flag: string;
  /** For dates and numbers; there are no Papiamentu formats, so the Dutch ones of Curaçao. */
  locale: string;
}

export const PAVE_LANGUAGES: PaveLanguageInfo[] = [
  { id: 'nl', nativeName: 'Nederlands', flag: '🇳🇱', locale: 'nl-NL' },
  { id: 'en', nativeName: 'English', flag: '🇬🇧', locale: 'en-NL' },
  { id: 'pap', nativeName: 'Papiamentu', flag: '🇨🇼', locale: 'nl-CW' },
];

export function isPaveLanguage(value: unknown): value is PaveLanguage {
  return value === 'nl' || value === 'en' || value === 'pap';
}

export function languageInfo(language: PaveLanguage) {
  return PAVE_LANGUAGES.find((entry) => entry.id === language) ?? PAVE_LANGUAGES[0]!;
}

/** The language of the browser when PAVE has it, otherwise Dutch. */
export function browserLanguage(languages: readonly string[]): PaveLanguage {
  for (const tag of languages) {
    const code = tag.toLowerCase().split('-')[0];
    if (isPaveLanguage(code)) return code;
  }
  return 'nl';
}

/** Long texts are messages and documents, not PAVE's own words. */
const MAX_PATTERN_LENGTH = 400;
const CACHE_LIMIT = 2000;
/**
 * Web only: a label and a value the page puts together, such as "Meer opties: Stage", "Gevonden, 3" or
 * "Stap 1 van 4 · Een cursus kiezen". When the whole text is not in the table, the pieces that are get translated.
 */
const SEPARATORS = [': ', ' · ', ', '];
const MAX_JOINED_LENGTH = 120;

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function letters(key: string) {
  return (key.replaceAll('%@', '').match(/\p{L}/gu) ?? []).length;
}

/** Puts the values in the %@s of a translation, in order, or by number for %1$@. */
export function fillTranslation(translation: string, values: string[]) {
  let next = 0;
  return translation.replace(/%(?:(\d+)\$)?@/g, (_, number: string | undefined) => {
    if (number) return values[Number(number) - 1] ?? '';
    return values[next++] ?? '';
  });
}

/**
 * Turns a Dutch text into another language. A text that is not in the table stays Dutch. Keys with %@ stand for texts
 * with a value in them, such as "Na %@ minuten": the value is taken from the Dutch text and put in the same place in
 * the translation.
 */
export class PaveTranslationTable {
  private readonly exact: Map<string, string>;
  private readonly patterns: { regex: RegExp; translation: string; isLoose: boolean; startsWithValue: boolean }[];
  private readonly cache = new Map<string, string>();

  constructor(entries: Record<string, string>) {
    this.exact = new Map(Object.entries(entries));
    this.patterns = Object.entries(entries)
      // A key of only values, like "%@ · %@", would fit almost any text.
      .filter(([key]) => key.includes('%@') && letters(key) >= 3)
      .map(([key, translation]) => ({
        regex: new RegExp(`^${key.split('%@').map(escapeRegExp).join('(.+?)')}$`, 's'),
        translation,
        isLoose: letters(key) < 6,
        startsWithValue: key.startsWith('%@'),
      }))
      // Longer keys first, so "Na %@ minuten" does not lose to a shorter key that also fits.
      .sort((a, b) => b.regex.source.length - a.regex.source.length);
  }

  /** The translation of exactly this key, or null. */
  entry(key: string) {
    return this.exact.get(key) ?? null;
  }

  translate(text: string, isValue = false): string {
    if (!text) return text;
    const hit = this.exact.get(text) ?? (isValue ? undefined : this.cache.get(text));
    if (hit !== undefined) return hit;
    let result = isValue ? text : this.translateLabel(text);
    if (result === text && text.length <= MAX_PATTERN_LENGTH) {
      for (const { regex, translation, isLoose, startsWithValue } of this.patterns) {
        const match = regex.exec(text);
        if (!match) continue;
        const values = match.slice(1);
        // Inside another text, "%@ kiezen" would also fit a title of your own, such as a step "Een cursus kiezen";
        // "%@ bewijsstukken" with a number still counts.
        if (isValue && startsWithValue && !values.every((value) => /^\d+$/.test(value))) continue;
        // A key with few words of its own, like "%@ bij %@", would also fit a sentence you wrote yourself: it only
        // counts when each value is a name or a number of at most two words.
        if (isLoose && values.some((value) => value.split(' ').length > 2)) continue;
        // A value with a " · " in it is more than one thing; those are translated piece by piece below.
        if (values.some((value) => value.includes(' · '))) continue;
        // A value can be a translatable text itself, such as "morgen" in "wordt dan morgen verwijderd".
        result = fillTranslation(translation, values.map((value) => (value === text ? value : this.translate(value, true))));
        break;
      }
    }
    if (result === text && !isValue && text.length <= MAX_JOINED_LENGTH) result = this.translatePieces(text);
    if (isValue) return result;
    if (this.cache.size > CACHE_LIMIT) this.cache.clear();
    this.cache.set(text, result);
    return result;
  }

  /** "Verwijder sollicitatie: Junior developer, Kade": a label that is a key, then a name of yours. */
  private translateLabel(text: string) {
    const end = text.indexOf(': ');
    const label = end > 0 ? this.exact.get(text.slice(0, end)) : undefined;
    if (label === undefined) return text;
    const rest = text.slice(end + 2);
    return `${label}: ${this.exact.get(rest) ?? rest}`;
  }

  /** Only pieces that are a key themselves, or a key with numbers in it ("Stap 1 van 4"): never a sentence of yours. */
  private translatePieces(text: string) {
    for (const separator of SEPARATORS) {
      const pieces = text.split(separator);
      if (pieces.length < 2 || pieces.length > 3) continue;
      const translated = pieces.map((piece) => this.exact.get(piece) ?? this.withNumbers(piece) ?? piece);
      if (translated.some((piece, index) => piece !== pieces[index])) return translated.join(separator);
    }
    return text;
  }

  private withNumbers(piece: string) {
    if (!/\d/.test(piece)) return null;
    for (const { regex, translation } of this.patterns) {
      const values = regex.exec(piece)?.slice(1);
      if (values?.every((value) => /^\d+$/.test(value))) return fillTranslation(translation, values);
    }
    return null;
  }
}

/** The language the page is shown in, once its table has loaded (set by plugins/language.client.ts). */
const shown = shallowRef<{ locale: string; table: PaveTranslationTable | null }>({ locale: 'nl-NL', table: null });

export function showLanguage(language: PaveLanguage, table: PaveTranslationTable | null) {
  shown.value = { locale: languageInfo(language).locale, table };
}

/** Dates and numbers in the language PAVE is shown in (iOS PaveLanguage.locale). Read it while drawing, so a date changes with the language. */
export function paveLocale() {
  return shown.value.locale;
}

/**
 * A short Dutch text with values, such as "%@ - nu", in the language PAVE is shown in (iOS PaveTranslator.format).
 * For keys with fewer than 3 letters of their own, which the page translation does not fill in.
 */
export function paveFormat(key: string, ...values: string[]) {
  return fillTranslation(shown.value.table?.entry(key) ?? key, values);
}

/** A Dutch text in the language PAVE is shown in, for texts that are put together before the page shows them. */
export function paveTranslate(text: string) {
  return shown.value.table?.translate(text) ?? text;
}
