import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import { ref } from 'vue';
import { PAGE_ONBOARDING, PAGE_ONBOARDING_MESSAGES, pageOnboardingFor, readSeenPageOnboarding } from '../app/utils/ayla/aylaPageOnboarding.ts';
import { onboardingCardPosition } from '../app/utils/ayla/aylaOnboardingLayout.ts';

const source = stripTypeScriptTypes(readFileSync(new URL('../app/composables/ayla/useAylaPageOnboarding.ts', import.meta.url), 'utf8'))
  .replace(/^import .*;\r?\n/gm, '').replaceAll('import.meta.client', 'true').replace('export function', 'function');

function device({ storage = new Map(), blocked = false } = {}) {
  const states = new Map();
  const context = {
    PAGE_ONBOARDING_MESSAGES, pageOnboardingFor, readSeenPageOnboarding,
    localStorage: {
      getItem: (key) => { if (blocked) throw new Error('Storage unavailable'); return storage.get(key); },
      setItem: (key, value) => { if (blocked) throw new Error('Storage unavailable'); storage.set(key, value); },
    },
    useState: (key, initial) => {
      if (!states.has(key)) states.set(key, ref(initial()));
      return states.get(key);
    },
  };
  vm.createContext(context);
  vm.runInContext(`${source}\nthis.createOnboarding = useAylaPageOnboarding;`, context);
  return { pages: context.createOnboarding(), storage, anotherConsumer: context.createOnboarding, block: () => { blocked = true; } };
}

function open(pages, path, visibleTargets = []) {
  pages.load();
  pages.request(path);
  return pages.start(path, visibleTargets);
}

test('all seven destinations outside AYLA keep their page explanation', () => {
  assert.deepEqual(PAGE_ONBOARDING.map((page) => page.path), ['/kluis', '/vacatures', '/plan', '/berichten', '/profiel', '/instellingen', '/meldingen']);
  for (const page of PAGE_ONBOARDING) {
    assert.ok(page.steps.length >= 3);
    assert.equal(page.steps[0].target, null);
    assert.ok(page.steps.every((step) => step.title.trim() && step.text.trim()));
    assert.equal(pageOnboardingFor(`${page.path}/`), page);
  }
  assert.equal(pageOnboardingFor('/instellingen/account'), undefined);
  assert.equal(pageOnboardingFor('/kluis/bewijs/123'), undefined);
});

test('iOS covers every web page topic in the same order', () => {
  const ios = readFileSync(new URL('../../ios/PAVE/Features/Onboarding/PageOnboarding.swift', import.meta.url), 'utf8');
  const destinations = [...ios.matchAll(/PageOnboarding\(destination: \.(\w+), steps: \[([\s\S]*?)\n        \]\)/g)];
  assert.deepEqual(destinations.map((match) => match[1]), PAGE_ONBOARDING.map((page) => page.id));
  for (const [index, page] of PAGE_ONBOARDING.entries()) {
    const steps = [...destinations[index][2].matchAll(/\.init\(title: (".*?"), text: (".*?"), target:/g)];
    assert.deepEqual(steps.map((match) => [JSON.parse(match[1]), JSON.parse(match[2])]), page.steps.map((step) => [step.title, step.text]));
  }
});

test('loading or opening an arbitrary route never starts a page tour', () => {
  const { pages, storage } = device();
  pages.load();
  assert.equal(pages.state.value.active, null);
  assert.equal(pages.start('/kluis', []), false);
  assert.equal(storage.size, 0);
  pages.request('/kluis');
  assert.equal(pages.start('/plan', []), false);
  assert.equal(pages.state.value.pending, '/kluis');
  assert.equal(pages.start('/kluis', []), true);
});

test('navigation intent can wait for storage and the page to become ready', () => {
  const { pages } = device();
  pages.request('/kluis');
  assert.equal(pages.start('/kluis', []), false);
  pages.load();
  assert.equal(pages.start('/kluis', []), true);
});

test('a page is remembered when displayed, including skip or reload before an answer', () => {
  const first = device();
  assert.equal(open(first.pages, '/kluis'), true);
  assert.deepEqual(JSON.parse(first.storage.get('pave-page-onboarding')), { version: 1, seen: ['vault'] });
  const reload = device({ storage: first.storage });
  assert.equal(open(reload.pages, '/kluis'), false);
  first.pages.stop();
  first.pages.request('/kluis');
  assert.equal(first.pages.state.value.pending, null);
  assert.equal(open(reload.pages, '/plan'), true);
  assert.equal(open(device().pages, '/kluis'), true);
});

test('consumers share state, while another tab rechecks persisted history before displaying', () => {
  const first = device();
  const second = device({ storage: first.storage });
  first.pages.load();
  second.pages.load();
  second.pages.request('/kluis');
  assert.equal(open(first.pages, '/kluis'), true);
  assert.equal(first.anotherConsumer().state, first.pages.state);
  assert.equal(second.pages.start('/kluis', []), false);
  assert.equal(second.pages.state.value.active, null);
  assert.equal(second.pages.state.value.pending, null);
});

test('modified clicks, middle clicks and unknown destinations leave no pending tour', () => {
  const { pages } = device();
  for (const event of [{ button: 1 }, { button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }]) pages.request('/kluis', event);
  pages.request('/unknown');
  assert.equal(pages.state.value.pending, null);
  pages.request('/kluis', { button: 0 });
  assert.equal(pages.state.value.pending, '/kluis');
});

test('Previous is bounded, Next completes the last step, and leaving cancels pending or active tours', () => {
  const { pages } = device();
  open(pages, '/kluis');
  pages.previous();
  assert.equal(pages.state.value.active.step, 0);
  pages.next();
  assert.equal(pages.state.value.active.step, 1);
  pages.previous();
  assert.equal(pages.state.value.active.step, 0);
  for (let step = 0; step < 4; step++) pages.next();
  assert.equal(pages.state.value.active, null);
  pages.next();
  pages.previous();
  pages.request('/plan');
  pages.leave('/profiel');
  assert.equal(pages.state.value.pending, null);
  assert.equal(open(pages, '/plan'), true);
  pages.leave('/plan');
  assert.equal(pages.state.value.active.id, 'plan');
  pages.leave('/profiel');
  assert.equal(pages.state.value.active, null);
});

test('email instructions match the available account controls', () => {
  const unlinked = device();
  open(unlinked.pages, '/berichten', ['messages-connect']);
  assert.deepEqual(Array.from(unlinked.pages.state.value.active.steps, (step) => step.target), [null, 'messages-connect']);
  const linked = device();
  open(linked.pages, '/berichten', ['messages-compose', 'messages-search', 'messages-more']);
  assert.deepEqual(Array.from(linked.pages.state.value.active.steps, (step) => step.target), [null, 'messages-compose', 'messages-search', 'messages-more']);
});

test('optional controls are omitted without hiding the remaining page explanation', () => {
  const { pages } = device();
  open(pages, '/vacatures');
  assert.deepEqual(Array.from(pages.state.value.active.steps, (step) => step.target), [null, 'vacancies-tabs', 'vacancies-results']);
  pages.stop();
  open(pages, '/plan', ['plan-new']);
  assert.equal(pages.state.value.active.steps.length, 4);
});

test('reset makes every previously visited page eligible again without changing general onboarding', () => {
  const { pages, storage } = device();
  storage.set('pave-onboarding:ravi', '{"version":3,"status":"completed","step":8}');
  open(pages, '/kluis');
  pages.stop();
  open(pages, '/plan');
  assert.equal(pages.reset(), true);
  assert.equal(pages.state.value.active, null);
  assert.equal(pages.state.value.pending, null);
  assert.equal(pages.state.value.seen.length, 0);
  assert.equal(open(device({ storage }).pages, '/kluis'), true);
  assert.equal(storage.get('pave-onboarding:ravi'), '{"version":3,"status":"completed","step":8}');
});

test('AYLA never starts a separate page explanation, including after reset or with earlier browser history', () => {
  for (const seen of [[], ['ayla', 'vault']]) {
    const storage = new Map([['pave-page-onboarding', JSON.stringify({ version: 1, seen })]]);
    const { pages } = device({ storage });
    pages.load();
    assert.equal(pages.state.value.seen.includes('ayla'), false);
    for (const path of ['/', '/ayla', '/ayla/chat-id']) {
      assert.equal(pageOnboardingFor(path), undefined);
      assert.equal(open(pages, path), false);
      assert.equal(pages.state.value.pending, null);
    }
    pages.reset();
    assert.equal(open(pages, '/'), false);
    assert.equal(pages.state.value.active, null);
    assert.equal(pages.state.value.pending, null);
  }
});

test('a broad vacancy-results highlight cannot force an otherwise fitting card to scroll', () => {
  const position = onboardingCardPosition({ width: 1024, height: 768, cardHeight: 340, unit: 4, anchor: { top: 260, right: 960, bottom: 720 } });
  assert.ok(parseFloat(position.maxHeight) >= 340);
  assert.ok(parseFloat(position.top) >= 16);
  assert.ok(parseFloat(position.top) + 340 <= 752);
  assert.ok(parseFloat(position.top) < 260);
});

test('the full card fits above a chatbox or below a top-of-page control', () => {
  const composer = { top: 620, right: 800, bottom: 730 };
  const above = onboardingCardPosition({ width: 1024, height: 768, cardHeight: 300, unit: 4, anchor: composer });
  assert.ok(parseFloat(above.top) + 300 < composer.top);
  const toolbar = { top: 80, right: 960, bottom: 120 };
  const below = onboardingCardPosition({ width: 1024, height: 768, cardHeight: 300, unit: 4, anchor: toolbar });
  assert.ok(parseFloat(below.top) > toolbar.bottom);
});

test('narrow screens use the available viewport; scrolling is reserved for content taller than the screen', () => {
  const normal = onboardingCardPosition({ width: 390, height: 700, cardHeight: 400, unit: 4, anchor: { top: 300, right: 370, bottom: 560 } });
  assert.equal(parseFloat(normal.width), 358);
  assert.ok(parseFloat(normal.maxHeight) >= 400);
  const largeText = onboardingCardPosition({ width: 390, height: 500, cardHeight: 740, unit: 6, anchor: null });
  assert.equal(parseFloat(largeText.maxHeight), 452);
  assert.equal(parseFloat(largeText.top), 24);
});

test('malformed or future progress is preserved and does not silently start a tour', () => {
  for (const value of ['invalid json', '{"version":2,"seen":["vault"]}', '{"version":1,"seen":[123]}']) {
    const { pages, storage } = device({ storage: new Map([['pave-page-onboarding', value]]) });
    assert.equal(open(pages, '/kluis'), false);
    assert.equal(pages.state.value.problem, PAGE_ONBOARDING_MESSAGES.loadFailed);
    assert.equal(storage.get('pave-page-onboarding'), value);
    assert.equal(pages.reset(), true);
    assert.equal(open(pages, '/kluis'), true);
  }
  assert.deepEqual(readSeenPageOnboarding({ version: 1, seen: ['vault', 'unknown', 'vault', 'plan'] }), ['vault', 'plan']);
});

test('blocked storage shows a retry message and does not open a tour or forget seen pages', () => {
  const unavailable = device({ blocked: true });
  assert.equal(open(unavailable.pages, '/kluis'), false);
  assert.equal(unavailable.pages.state.value.problem, PAGE_ONBOARDING_MESSAGES.loadFailed);
  const current = device();
  open(current.pages, '/kluis');
  current.pages.stop();
  current.block();
  current.pages.request('/plan');
  assert.equal(current.pages.start('/plan', []), false);
  assert.equal(current.pages.state.value.active, null);
  assert.equal(current.pages.state.value.problem, PAGE_ONBOARDING_MESSAGES.saveFailed);
  assert.equal(current.pages.reset(), false);
  assert.deepEqual(Array.from(current.pages.state.value.seen), ['vault']);
});
