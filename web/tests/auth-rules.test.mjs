import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPasswordRules, PASSWORD_SYMBOLS } from '../app/utils/auth/passwordRules.ts';

const SYMBOL_RULE = 'Minimaal één speciaal teken';

function missing(password) {
  return getPasswordRules(password)
    .filter((rule) => !rule.isMet)
    .map((rule) => rule.label);
}

test('a strong password meets every rule', () => {
  assert.deepEqual(missing('BrightFuture!2026'), []);
});

test('a password shows what it still misses while you type', () => {
  assert.deepEqual(missing(''), [
    'Minimaal 12 tekens',
    'Hoofdletters en kleine letters',
    'Minimaal één cijfer',
    SYMBOL_RULE,
  ]);
  assert.deepEqual(missing('Brightfuture'), ['Minimaal één cijfer', SYMBOL_RULE]);
  assert.deepEqual(missing('Brightfuture2026'), [SYMBOL_RULE]);
  assert.deepEqual(missing('bright future!2026'), ['Hoofdletters en kleine letters']);
  assert.deepEqual(missing('Bright!2026'), ['Minimaal 12 tekens']);
});

test('only the symbols Supabase accepts count as a symbol', () => {
  assert.equal(PASSWORD_SYMBOLS, '!@#$%^&*()_+-=[]{};\'\\:"|<>?,./`~');
  for (const symbol of PASSWORD_SYMBOLS) {
    assert.deepEqual(missing(`Brightfuture2026${symbol}`), [], symbol);
  }
  for (const other of ['€', '§', '°', ' ', '×']) {
    assert.deepEqual(missing(`Brightfuture2026${other}`), [SYMBOL_RULE], other);
  }
});
