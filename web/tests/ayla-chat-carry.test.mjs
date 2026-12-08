import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evidencePage, isOnAylaScreen, itemAskedFor, meansOnScreen, openChatIdOf, placeWithChat } from '../app/utils/ayla/aylaChatCarry.ts';

const onChat = { path: '/ayla/abc', query: {} };
const onVault = { path: '/kluis', query: { chat: 'abc', map: 'stages' } };

test('the open chat is the chat page or the chat beside a page', () => {
  assert.equal(openChatIdOf(onChat), 'abc');
  assert.equal(openChatIdOf(onVault), 'abc');
  assert.equal(openChatIdOf({ path: '/kluis', query: {} }), null);
  assert.equal(openChatIdOf({ path: '/ayla/geheugen', query: {} }), null);
  assert.equal(openChatIdOf({ path: '/', query: {} }), null);
});

test('a place in the menu takes the open chat along', () => {
  assert.deepEqual(placeWithChat('/kluis', onChat), { path: '/kluis', query: { chat: 'abc' } });
  assert.deepEqual(placeWithChat('/vacatures', onVault), { path: '/vacatures', query: { chat: 'abc' } });
  assert.deepEqual(placeWithChat('/plan', onVault), { path: '/plan', query: { chat: 'abc' } });
  assert.deepEqual(placeWithChat('/instellingen', onChat), { path: '/instellingen', query: { chat: 'abc' } });
});

test('Ayla leads back to the open chat, and from the chat to a new one', () => {
  assert.equal(placeWithChat('/', onVault), '/ayla/abc');
  assert.equal(placeWithChat('/', onChat), '/');
});

test('without a chat, or with a locked one, the places are the plain pages', () => {
  assert.equal(placeWithChat('/kluis', { path: '/plan', query: {} }), '/kluis');
  assert.equal(placeWithChat('/', { path: '/plan', query: {} }), '/');
  assert.equal(placeWithChat('/kluis', onChat, null), '/kluis');
});

test('her cards show on the start screen and in a chat only', () => {
  assert.equal(isOnAylaScreen('/'), true);
  assert.equal(isOnAylaScreen('/ayla/abc'), true);
  assert.equal(isOnAylaScreen('/ayla/geheugen'), false);
  assert.equal(isOnAylaScreen('/kluis'), false);
});

test('one piece of evidence opens in the vault with the chat beside it', () => {
  assert.deepEqual(evidencePage('item-1', 'abc'), { path: '/kluis', query: { item: 'item-1', chat: 'abc' } });
  assert.deepEqual(evidencePage('item-1', null), { path: '/kluis', query: { item: 'item-1' } });
});

const items = [
  { id: '1', title: 'Leidinggevende', organisationName: 'PLUS' },
  { id: '2', title: 'Stage front-end developer', organisationName: 'Studio Noord' },
  { id: '3', title: 'Propedeuse ICT', organisationName: 'Fontys' },
  { id: '4', title: 'Stage marketing', organisationName: 'Bureau Zuid' },
];

test('the evidence a question names is found by its title and organisation', () => {
  assert.equal(itemAskedFor('kun je leidinggevende PLUS bewijs openen?', items)?.id, '1');
  assert.equal(itemAskedFor('Open mijn propedeuse', items)?.id, '3');
  assert.equal(itemAskedFor('laat mijn stage bij Studio Noord zien', items)?.id, '2');
  assert.equal(itemAskedFor('open leidinggevende plus', items)?.id, '1');
  assert.equal(itemAskedFor("Naar het bewijsstuk 'Leidinggevende Plus'", items)?.id, '1');
});

test('nothing opens when the question names no evidence or two fit equally well', () => {
  assert.equal(itemAskedFor('open mijn kluis', items), null);
  assert.equal(itemAskedFor('open mijn stage', items), null);
  assert.equal(itemAskedFor('wat vind je van mijn propedeuse?', items), null);
  assert.equal(itemAskedFor('open het bewijs', items), null);
  assert.equal(itemAskedFor('ik ben op zoek naar een stage zoals die bij Studio Noord', items), null);
  assert.equal(itemAskedFor('laat me weten wat je van mijn propedeuse vindt', items), null);
  assert.equal(itemAskedFor('open mijn propedeuse en vertel me daarna uitgebreid welke vacatures daar het beste bij passen', items), null);
});

test('"dit" and the like mean what is open on the page, a name never does', () => {
  for (const words of ['dit', 'Deze', 'deze map', 'dit bewijs', 'het open bewijs', 'dit plan']) assert.equal(meansOnScreen(words), true, words);
  for (const words of ['Diploma HBO-ICT', 'de map Stages', 'Krediet', '', undefined]) assert.equal(meansOnScreen(words), false, String(words));
});
