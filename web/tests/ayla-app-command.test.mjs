import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appCommandIn } from '../app/utils/ayla/aylaAppCommand.ts';

const folders = [{ id: 'f1', name: 'Stages' }, { id: 'f2', name: 'Diploma’s' }];
const items = [
  { id: 'i1', name: 'Leidinggevende PLUS' },
  { id: 'i2', name: 'Propedeuse ICT' },
  { id: 'i3', name: 'Stages bij Studio Noord' },
];
const act = (does, value, target) => ({ kind: 'action', action: { do: does, ...(value ? { value } : {}), ...(target ? { target } : {}) } });
const command = (text, extra = {}) => appCommandIn(text, { folders, items, ...extra });

test('evidence opens by its name, however it is asked', () => {
  for (const text of [
    'open leidinggevende plus',
    'Open mijn bewijs Leidinggevende PLUS',
    "Naar het bewijsstuk 'Leidinggevende Plus'",
    'laat leidinggevende plus zien',
    'leidinggevende plus openen',
    'kun je leidinggevende PLUS bewijs openen?',
    'open leidinggevende plus alsjeblieft',
  ]) assert.deepEqual(command(text), { kind: 'item', itemId: 'i1' }, text);
});

test('a folder opens by its name, and wins from evidence when the words say map', () => {
  assert.deepEqual(command('open de map Stages'), act('openFolder', undefined, 'Stages'));
  assert.deepEqual(command('open stages'), act('openFolder', undefined, 'Stages'));
  assert.deepEqual(command('open diplomas'), act('openFolder', undefined, 'Diploma’s'));
  assert.deepEqual(command('open stages bij studio noord'), { kind: 'item', itemId: 'i3' });
});

test('a sentence about evidence stays a question for Ayla', () => {
  for (const text of [
    'wat vind je van mijn propedeuse ict?',
    'ik ga naar mijn stages kijken voor een vacature',
    'open leidinggevende plus en zet het thema op blauw',
    'open leidinggevende plus en vertel wat ik daar leerde',
    'welke vaardigheden haal je uit leidinggevende plus',
    'open iets wat niet bestaat',
  ]) assert.equal(command(text), null, text);
});

test('settings change at once', () => {
  assert.deepEqual(command('zet het thema op blauw'), act('setTheme', 'blue'));
  assert.deepEqual(command('maak het donker'), act('setDisplayMode', 'dark'));
  assert.deepEqual(command('donkere modus uit'), act('setDisplayMode', 'light'));
  assert.deepEqual(command('maak de tekst groter'), act('setTextSize', 'bigger'));
  assert.deepEqual(command('zet de kluis op lijst'), act('setVaultLayout', 'list'));
  assert.deepEqual(command('zet tekst bij praten uit'), act('setVoiceText', 'off'));
  assert.deepEqual(command('open privacy'), act('openSettingsPage', 'privacy'));
  assert.equal(command('blauw'), null);
  assert.deepEqual(command('blauw', { inSettings: true }), act('setTheme', 'blue'));
  assert.equal(command('maak een cv met een blauwe kop'), null);
});

test('vacancies, back and close', () => {
  assert.deepEqual(command('open mijn bewaarde vacatures'), act('openSavedVacancies'));
  assert.deepEqual(command('bewaar de tweede vacature'), act('saveVacancy', '2'));
  assert.deepEqual(command('bewaar deze vacature'), act('saveVacancy'));
  assert.deepEqual(command('open de laatste vacature'), act('openVacancy', 'last'));
  assert.deepEqual(command('toon de vacatures'), { kind: 'chatVacancies' });
  assert.equal(command('zoek nieuwe vacatures'), null);
  assert.deepEqual(command('ga terug'), act('back'));
  assert.deepEqual(command('sluit de kluis'), act('close'));
});
