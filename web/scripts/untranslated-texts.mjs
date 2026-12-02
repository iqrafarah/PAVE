// Lists the Dutch texts of the web (app/utils/**/*Messages.ts) that neither the iOS table (public/i18n/en.json) nor
// the web's own table (public/i18n/web-en.json) translates yet, so they can be added to public/i18n/web-*.json.
// Texts with a value become keys with %@, as in the iOS table:
//   node scripts/untranslated-texts.mjs > untranslated.json
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const known = { ...read(join(root, 'public/i18n/en.json')), ...read(join(root, 'public/i18n/web-en.json')) };

// Texts that stay Dutch on purpose, as on iOS: the plain letter made from the vault (applyLetterLines, PAVECore
// ApplicationBuilder) is the learner's own document, and the words that join vacancy names in a question to Ayla are
// part of what is sent to her.
const STAYS_DUTCH = new Set([
  'Met vriendelijke groet,',
  'Beste team van %@,',
  'Graag stel ik mij voor bij %@. Ik ben benieuwd of er bij jullie een plek is waar ik kan bijdragen.',
  'Met veel interesse las ik de vacature %@ bij %@. Graag stel ik mij voor.',
  ' bij %@',
  ' Ik werkte daar met %@.',
  '%@%@: hier deed ik ervaring op die %@.%@',
  'ik graag bij jullie inzet',
  'past bij deze functie',
  'Ik vertel graag in een gesprek meer over wat ik kan betekenen voor %@.',
  ' met ',
]);

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/[mM]essages\.ts$/.test(name)) files.push(full);
  }
})(join(root, 'app/utils'));

// The strings of a file, comments left out. A template literal becomes one text with %@ for each ${…}; the strings
// inside a ${…} count as texts of their own, as the translation fills them in separately.
function strings(source) {
  const result = [];
  let i = 0;
  function quoted(quote) {
    let text = '';
    while (i < source.length && source[i] !== quote && source[i] !== '\n') {
      if (source[i] === '\\') {
        text += source.slice(i, i + 2);
        i += 2;
      } else text += source[i++];
    }
    i++;
    return text;
  }
  function template() {
    let text = '';
    while (i < source.length && source[i] !== '`') {
      if (source[i] === '\\') {
        text += source.slice(i, i + 2);
        i += 2;
      } else if (source.startsWith('${', i)) {
        i += 2;
        code(true);
        text += '%@';
      } else text += source[i++];
    }
    i++;
    return text;
  }
  function code(isExpression) {
    let depth = 0;
    while (i < source.length) {
      const char = source[i];
      if (source.startsWith('//', i)) i = source.includes('\n', i) ? source.indexOf('\n', i) : source.length;
      else if (source.startsWith('/*', i)) i = source.includes('*/', i + 2) ? source.indexOf('*/', i + 2) + 2 : source.length;
      else if (char === "'" || char === '"') {
        i++;
        result.push(quoted(char));
      } else if (char === '`') {
        i++;
        result.push(template());
      } else {
        if (char === '{') depth++;
        if (char === '}' && isExpression && depth-- === 0) {
          i++;
          return;
        }
        i++;
      }
    }
  }
  code(false);
  return result;
}

const found = new Set();
for (const file of files) {
  for (const raw of strings(readFileSync(file, 'utf8'))) {
    const value = raw
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n');
    if (!/\p{L}{3}/u.test(value) || /^[a-z0-9_\-/.~#:]+$/i.test(value.replaceAll('%@', '')) || value.startsWith('~/')) continue;
    if (/^[a-z-]+(\s[a-z-]+)*$/.test(value) && !/[aeiou]{1}[a-z]*\s/.test(value)) continue;
    if (known[value] || STAYS_DUTCH.has(value)) continue;
    found.add(value);
  }
}
process.stdout.write(`${JSON.stringify([...found].sort(), null, 1)}\n`);
