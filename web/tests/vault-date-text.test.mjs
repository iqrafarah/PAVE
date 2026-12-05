import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatTypedVaultDate,
  isVaultDateValue,
  parseVaultDateText,
  toVaultDateText,
} from '../app/utils/vault/vaultDateText.ts';

test('the dashes come by themselves while you type a day', () => {
  const steps = ['1', '15', '150', '1503', '15032', '150320', '1503202', '15032026'];
  assert.deepEqual(
    steps.map((raw) => formatTypedVaultDate(raw, 'day')),
    ['1', '15-', '15-0', '15-03-', '15-03-2', '15-03-20', '15-03-202', '15-03-2026'],
  );
  assert.equal(formatTypedVaultDate('15-03-20261', 'day'), '15-03-2026');
});

test('typing over the dashes yourself works the same', () => {
  assert.equal(formatTypedVaultDate('15-', 'day'), '15-');
  assert.equal(formatTypedVaultDate('15--', 'day'), '15-');
  assert.equal(formatTypedVaultDate('15-03-2026', 'day'), '15-03-2026');
});

test('one digit and a separator makes a day or month of two digits', () => {
  assert.equal(formatTypedVaultDate('5-', 'day'), '05-');
  assert.equal(formatTypedVaultDate('5-3-2026', 'day'), '05-03-2026');
  assert.equal(formatTypedVaultDate('5/3/2026', 'day'), '05-03-2026');
  assert.equal(formatTypedVaultDate('5.3.2026', 'day'), '05-03-2026');
  assert.equal(formatTypedVaultDate('3 2026', 'month'), '03-2026');
});

test('deleting does not put a dash back', () => {
  assert.equal(formatTypedVaultDate('15-03', 'day', true), '15-03');
  assert.equal(formatTypedVaultDate('15', 'day', true), '15');
  assert.equal(formatTypedVaultDate('03', 'month', true), '03');
});

test('a month is typed as mm-jjjj', () => {
  assert.equal(formatTypedVaultDate('03', 'month'), '03-');
  assert.equal(formatTypedVaultDate('032026', 'month'), '03-2026');
  assert.equal(formatTypedVaultDate('0320261', 'month'), '03-2026');
});

test('a pasted ISO date is turned around', () => {
  assert.equal(formatTypedVaultDate('2026-03-15', 'day'), '15-03-2026');
  assert.equal(formatTypedVaultDate('2026-03', 'month'), '03-2026');
});

test('the text becomes the value of the draft', () => {
  assert.deepEqual(parseVaultDateText('', 'day'), { status: 'empty', value: '' });
  assert.deepEqual(parseVaultDateText('15-03-2026', 'day'), { status: 'valid', value: '2026-03-15' });
  assert.deepEqual(parseVaultDateText('5-3-2026', 'day'), { status: 'valid', value: '2026-03-05' });
  assert.deepEqual(parseVaultDateText('29-02-2024', 'day'), { status: 'valid', value: '2024-02-29' });
  assert.deepEqual(parseVaultDateText('03-2026', 'month'), { status: 'valid', value: '2026-03' });
});

test('a date that is not finished or does not exist is not a date', () => {
  assert.equal(parseVaultDateText('15-03-', 'day').status, 'incomplete');
  assert.equal(parseVaultDateText('15-03-20', 'day').status, 'incomplete');
  assert.equal(parseVaultDateText('31-02-2026', 'day').status, 'invalid');
  assert.equal(parseVaultDateText('29-02-2026', 'day').status, 'invalid');
  assert.equal(parseVaultDateText('15-13-2026', 'day').status, 'invalid');
  assert.equal(parseVaultDateText('00-03-2026', 'day').status, 'invalid');
  assert.equal(parseVaultDateText('13-2026', 'month').status, 'invalid');
  assert.equal(parseVaultDateText('03-20', 'month').status, 'incomplete');
});

test('a date that does not exist names the part that is wrong', () => {
  assert.equal(parseVaultDateText('11-2120', 'month').wrongPart, 'year');
  assert.equal(parseVaultDateText('11-1899', 'month').wrongPart, 'year');
  assert.equal(parseVaultDateText('13-2026', 'month').wrongPart, 'month');
  assert.equal(parseVaultDateText('15-03-2120', 'day').wrongPart, 'year');
  assert.equal(parseVaultDateText('15-13-2026', 'day').wrongPart, 'month');
  assert.equal(parseVaultDateText('31-02-2026', 'day').wrongPart, 'day');
  const thisYear = new Date().getFullYear();
  assert.equal(parseVaultDateText(`11-${thisYear}`, 'month').status, 'valid');
  assert.equal(parseVaultDateText(`11-${thisYear + 1}`, 'month').wrongPart, 'year');
  assert.equal(parseVaultDateText(`15-03-${thisYear + 1}`, 'day').wrongPart, 'year');
});

test('a wrong month or day is said as soon as it is typed, before the year', () => {
  assert.deepEqual(parseVaultDateText('13', 'month'), { status: 'invalid', value: '13', wrongPart: 'month' });
  assert.equal(parseVaultDateText('13-', 'month').wrongPart, 'month');
  assert.equal(parseVaultDateText('00-', 'month').wrongPart, 'month');
  assert.equal(parseVaultDateText('15-13-', 'day').wrongPart, 'month');
  assert.equal(parseVaultDateText('15-13', 'day').wrongPart, 'month');
  assert.equal(parseVaultDateText('32-', 'day').wrongPart, 'day');
  assert.equal(parseVaultDateText('00', 'day').wrongPart, 'day');
  assert.equal(parseVaultDateText('31-04-', 'day').wrongPart, 'day');
  assert.equal(parseVaultDateText('30-02', 'day').wrongPart, 'day');
});

test('a part that is not finished is not judged yet', () => {
  assert.equal(parseVaultDateText('1', 'month').status, 'incomplete');
  assert.equal(parseVaultDateText('12-', 'month').status, 'incomplete');
  assert.equal(parseVaultDateText('15-1', 'day').status, 'incomplete');
  assert.equal(parseVaultDateText('3', 'day').status, 'incomplete');
  // 29 February depends on the year.
  assert.equal(parseVaultDateText('29-02-', 'day').status, 'incomplete');
  assert.equal(parseVaultDateText('29-02-2024', 'day').status, 'valid');
  assert.equal(parseVaultDateText('29-02-2026', 'day').wrongPart, 'day');
});

test('more than one wrong part is one message for the whole date', () => {
  const nextYear = new Date().getFullYear() + 1;
  assert.equal(parseVaultDateText(`13-${nextYear}`, 'month').wrongPart, 'several');
  assert.equal(parseVaultDateText('32-13-', 'day').wrongPart, 'several');
  assert.equal(parseVaultDateText(`15-13-${nextYear}`, 'day').wrongPart, 'several');
  assert.equal(parseVaultDateText(`32-03-${nextYear}`, 'day').wrongPart, 'several');
  assert.equal(parseVaultDateText('15-13-2026', 'day').wrongPart, 'month');
  assert.equal(parseVaultDateText(`15-03-${nextYear}`, 'day').wrongPart, 'year');
});

test('a saved date is shown as you would type it', () => {
  assert.equal(toVaultDateText('2026-03-15', 'day'), '15-03-2026');
  assert.equal(toVaultDateText('2026-03', 'month'), '03-2026');
  assert.equal(toVaultDateText('2026-03-15', 'month'), '03-2026');
  assert.equal(toVaultDateText('', 'day'), '');
});

test('only a whole date can be saved', () => {
  assert.equal(isVaultDateValue('2026-03-15', 'day'), true);
  assert.equal(isVaultDateValue('15-03-', 'day'), false);
  assert.equal(isVaultDateValue('31-02-2026', 'day'), false);
  assert.equal(isVaultDateValue('2026-03', 'month'), true);
  assert.equal(isVaultDateValue('13-2026', 'month'), false);
});
