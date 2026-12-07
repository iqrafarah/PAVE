import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import { computed, ref } from 'vue';
import { advanceOnboarding, ONBOARDING_MESSAGES, ONBOARDING_STARTER_QUESTIONS, ONBOARDING_STEPS, readOnboardingProgress } from '../app/utils/ayla/aylaOnboarding.ts';

const source = stripTypeScriptTypes(readFileSync(new URL('../app/composables/ayla/useAylaOnboarding.ts', import.meta.url), 'utf8'))
  .replace(/^import .*;\r?\n/gm, '').replaceAll('import.meta.client', 'true').replace('export function', 'function');

function device({ storage = new Map(), userId = 'ravi' } = {}) {
  const user = ref({ sub: userId });
  const states = new Map();
  const context = {
    computed, advanceOnboarding, ONBOARDING_MESSAGES, readOnboardingProgress,
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    useState: (key, initial) => {
      if (!states.has(key)) states.set(key, ref(initial()));
      return states.get(key);
    },
    useSupabaseUser: () => user,
    useUntypedSupabase: () => { throw new Error('Device onboarding must not access the account backend'); },
  };
  vm.createContext(context);
  vm.runInContext(`${source}\nthis.createOnboarding = useAylaOnboarding;`, context);
  return { onboarding: context.createOnboarding(), storage, user, anotherConsumer: context.createOnboarding };
}

function invite(onboarding) {
  onboarding.load();
  assert.equal(onboarding.canInvite.value, true);
  assert.equal(onboarding.showInvitation(), true);
}

test('loading makes an invitation eligible without displaying it or starting a modal tour', () => {
  const { onboarding, storage } = device();
  onboarding.load();
  assert.equal(onboarding.canInvite.value, true);
  assert.equal(onboarding.isInvited.value, false);
  assert.equal(onboarding.isTourActive.value, false);
  assert.equal(storage.size, 0);
});

test('the first actual display is remembered even when the user reloads without answering', () => {
  const first = device();
  invite(first.onboarding);
  assert.equal(first.onboarding.isInvited.value, true);
  assert.equal(first.onboarding.isTourActive.value, false);
  const reload = device({ storage: first.storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.canInvite.value, false);
  assert.equal(reload.onboarding.isInvited.value, false);
  assert.equal(reload.onboarding.isTourActive.value, false);
});

test('No is remembered through reload, sign-out and another account on the same device', () => {
  const first = device();
  invite(first.onboarding);
  assert.equal(first.onboarding.decline(), true);
  assert.equal(first.onboarding.isTourActive.value, false);
  const reload = device({ storage: first.storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.canInvite.value, false);
  reload.user.value = undefined;
  reload.onboarding.reset();
  reload.user.value = { sub: 'nina' };
  reload.onboarding.load();
  assert.equal(reload.onboarding.canInvite.value, false);
  assert.equal(reload.onboarding.state.value.progress, null);
});

test('a different device offers its own invitation to the same account', () => {
  const phone = device();
  invite(phone.onboarding);
  phone.onboarding.decline();
  const laptop = device();
  laptop.onboarding.load();
  assert.equal(laptop.onboarding.canInvite.value, true);
  assert.equal(laptop.onboarding.showInvitation(), true);
});

test('Yes starts at welcome, resumes its local step, goes back and completes every step', () => {
  const first = device();
  invite(first.onboarding);
  assert.equal(first.onboarding.accept(), true);
  assert.equal(first.onboarding.isInvited.value, false);
  assert.equal(first.onboarding.state.value.progress.step, 0);
  first.onboarding.next();
  first.onboarding.next();
  const reload = device({ storage: first.storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.step, 2);
  assert.equal(reload.onboarding.canInvite.value, false);
  reload.onboarding.previous();
  assert.equal(reload.onboarding.state.value.progress.step, 1);
  for (let step = 1; step < ONBOARDING_STEPS.length; step++) reload.onboarding.next();
  assert.equal(reload.onboarding.state.value.progress.status, 'completed');
  assert.equal(reload.onboarding.isTourActive.value, false);
  assert.equal(reload.onboarding.next(), false);
});

test('skipping is terminal on this device', () => {
  const first = device();
  invite(first.onboarding);
  first.onboarding.accept();
  first.onboarding.next();
  first.onboarding.skip();
  const reload = device({ storage: first.storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.status, 'skipped');
  assert.equal(reload.onboarding.canInvite.value, false);
  assert.equal(reload.onboarding.isTourActive.value, false);
});

test('the tour shows the menu button, the menu from top to bottom and ends with questions', () => {
  assert.deepEqual(ONBOARDING_STEPS.map((step) => [step.title, step.target, step.page]), [
    ['Welkom bij PAVE', null, '/'],
    ['Het menu', 'menu-button', '/'],
    ['Ayla', 'ayla', '/'],
    ['Kluis', 'vault', '/kluis'],
    ['Vacatures', 'vacancies', '/vacatures'],
    ['Plan', 'plan', '/plan'],
    ['Berichten', 'messages', '/berichten'],
    ['Profiel', 'profile', '/profiel'],
    ['Meldingen', 'notifications', '/meldingen'],
    ['Instellingen', 'settings', '/instellingen'],
    ['Beginnen met Ayla', null, '/'],
  ]);
  assert.equal(ONBOARDING_STARTER_QUESTIONS.length, 3);
  for (const step of ONBOARDING_STEPS) assert.ok(step.text.length <= 120, `"${step.title}" stays short`);
});

test('every place of the tour is in the rail and the PAVE button also on a phone', () => {
  const read = (file) => readFileSync(new URL(`../app/components/${file}`, import.meta.url), 'utf8');
  const rail = read('layout/LayoutIconRail.vue');
  for (const name of ONBOARDING_STEPS.map((step) => step.target).filter(Boolean)) {
    // Ayla is the first item of the rail on its own; the other places come from one map.
    assert.ok(rail.includes(`data-onboarding="${name}"`) || rail.includes(`'${name}'`), name);
  }
  assert.ok(read('layout/LayoutMenuLogo.vue').includes('data-onboarding="menu-button"'));
  // On a phone the menu opens for these steps, so each place must also be in the phone menu.
  const drawer = read('layout/LayoutMenuDrawer.vue');
  const inMenu = ONBOARDING_STEPS.filter((step) => step.menu).map((step) => step.target);
  assert.deepEqual(inMenu, ['ayla', 'vault', 'vacancies', 'plan', 'messages', 'profile', 'notifications', 'settings']);
  for (const name of inMenu) assert.ok(drawer.includes(`data-onboarding="${name}"`) || drawer.includes(`'${name}'`), name);
  // Instellingen: the gear in the rail; on a phone the profile, whose dropdown is the only way there.
  assert.ok(drawer.includes('<div data-onboarding="settings"><LayoutAccountMenu'));
  assert.ok(ONBOARDING_STEPS.find((step) => step.target === 'settings').wideText.includes('tandwiel'));
});

test('an unfinished tour from an earlier format starts again at Welcome; finished choices stay', () => {
  for (const version of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    assert.deepEqual(readOnboardingProgress({ version, status: 'inProgress', step: 11 }), { version: 12, status: 'inProgress', step: 0 });
    for (const status of ['completed', 'declined', 'skipped']) {
      assert.deepEqual(readOnboardingProgress({ version, status, step: 4 }), { version: 12, status, step: 0 });
    }
  }
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 6, status: 'inProgress', step: 12 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(onboarding.isTourActive.value, true);
  assert.equal(onboarding.state.value.progress.step, 0);
  onboarding.next();
  const reload = device({ storage });
  reload.onboarding.load();
  assert.deepEqual(reload.onboarding.state.value.progress, { version: 12, status: 'inProgress', step: 1 });
});

test('skipping works from every step', () => {
  for (let step = 0; step < ONBOARDING_STEPS.length; step++) {
    const { onboarding } = device();
    invite(onboarding);
    onboarding.accept();
    for (let index = 0; index < step; index++) onboarding.next();
    assert.equal(onboarding.skip(), true);
    assert.equal(onboarding.isTourActive.value, false);
    assert.equal(onboarding.state.value.progress.status, 'skipped');
  }
});

test('a manual restart returns every previous tour status to Welcome and survives reload', () => {
  for (const status of ['completed', 'declined', 'skipped', 'inProgress']) {
    const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 1, status, step: 4 })]]);
    const { onboarding } = device({ storage });
    onboarding.load();
    assert.equal(onboarding.restart(), true);
    assert.equal(onboarding.state.value.progress.status, 'inProgress');
    assert.equal(onboarding.state.value.progress.step, 0);
    assert.equal(onboarding.isInvited.value, false);
    const reload = device({ storage });
    reload.onboarding.load();
    assert.equal(reload.onboarding.isTourActive.value, true);
    assert.equal(reload.onboarding.state.value.progress.step, 0);
    assert.equal(reload.onboarding.canInvite.value, false);
  }
});

test('a manual start before the invitation marks the device as introduced too', () => {
  const { onboarding, storage } = device();
  onboarding.load();
  assert.equal(onboarding.restart(), true);
  onboarding.skip();
  const other = device({ storage, userId: 'nina' });
  other.onboarding.load();
  assert.equal(other.onboarding.canInvite.value, false);
  assert.equal(other.onboarding.state.value.progress, null);
});

test('restarting cannot write before loading or after the account changes', () => {
  const { onboarding, storage, user } = device();
  assert.equal(onboarding.restart(), false);
  onboarding.load();
  user.value = { sub: 'nina' };
  assert.equal(onboarding.restart(), false);
  assert.equal(storage.size, 0);
});

test('a failed restart keeps the previous progress and reports the storage error', () => {
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 1, status: 'completed', step: 5 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  storage.set = () => { throw new Error('Storage blocked'); };
  assert.equal(onboarding.restart(), false);
  assert.equal(onboarding.state.value.progress.status, 'completed');
  assert.equal(onboarding.isTourActive.value, false);
  assert.equal(onboarding.state.value.problem, ONBOARDING_MESSAGES.saveFailed);
});

test('two tabs and multiple consumers cannot claim the invitation twice', () => {
  const storage = new Map();
  const first = device({ storage });
  const second = device({ storage });
  first.onboarding.load();
  second.onboarding.load();
  assert.equal(first.onboarding.showInvitation(), true);
  assert.equal(first.anotherConsumer().showInvitation(), false);
  assert.equal(second.onboarding.showInvitation(), false);
  assert.equal(second.onboarding.canInvite.value, false);
});

test('leaving the chat dismisses the invitation without offering it again', () => {
  const { onboarding } = device();
  invite(onboarding);
  onboarding.dismissInvitation();
  assert.equal(onboarding.isInvited.value, false);
  assert.equal(onboarding.showInvitation(), false);
  assert.equal(onboarding.accept(), false);
});

test('progress stays private to the account that started the tour', () => {
  const first = device();
  invite(first.onboarding);
  first.onboarding.accept();
  first.onboarding.next();
  const other = device({ storage: first.storage, userId: 'nina' });
  other.onboarding.load();
  assert.equal(other.onboarding.canInvite.value, false);
  assert.equal(other.onboarding.state.value.progress, null);
  assert.equal(other.onboarding.isTourActive.value, false);
});

test('existing local choices from the earlier format suppress another invitation', () => {
  for (const status of ['completed', 'declined', 'skipped', 'inProgress']) {
    const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ progress: { version: 1, status, step: 2 }, pending: true, updatedAt: '2026-12-03T12:00:00Z' })]]);
    const { onboarding } = device({ storage });
    onboarding.load();
    assert.equal(onboarding.canInvite.value, false);
    assert.equal(onboarding.isTourActive.value, status === 'inProgress');
    const other = device({ storage, userId: 'nina' });
    other.onboarding.load();
    assert.equal(other.onboarding.canInvite.value, false);
  }
});

test('blocked storage never leaves an empty invitation in place of the composer', () => {
  const storage = new Map();
  storage.set = () => { throw new Error('Storage blocked'); };
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(onboarding.showInvitation(), false);
  assert.equal(onboarding.canInvite.value, false);
  assert.equal(onboarding.isInvited.value, false);
  assert.equal(onboarding.state.value.problem, ONBOARDING_MESSAGES.saveFailed);
});

test('invalid or future progress cannot open or overwrite a tour', () => {
  for (const step of [-1, ONBOARDING_STEPS.length, 1.5, '2']) assert.equal(readOnboardingProgress({ version: 12, status: 'inProgress', step }), null);
  assert.equal(readOnboardingProgress({ version: 13, status: 'inProgress', step: 0 }), null);
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 12, status: 'completed', step: 11 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(onboarding.canInvite.value, false);
  assert.equal(onboarding.isTourActive.value, false);
  assert.equal(onboarding.accept(), false);
  assert.equal(onboarding.restart(), false);
  assert.equal(onboarding.state.value.problem, ONBOARDING_MESSAGES.loadFailed);
});

test('every step and message matches iOS, which also has search in its menu', () => {
  const ios = readFileSync(new URL('../../ios/PAVE/Features/Onboarding/OnboardingMessages.swift', import.meta.url), 'utf8');
  for (const [field, values] of [
    ['titles', ONBOARDING_STEPS.map((step) => step.title)],
    ['descriptions', ONBOARDING_STEPS.map((step) => step.text)],
    ['targets', ONBOARDING_STEPS.map((step) => step.target)],
  ]) {
    const saved = ios.match(new RegExp(`static let ${field}(?:: \\[String\\?\\])? = (\\[[\\s\\S]*?\n    \\])`))[1];
    const iosValues = JSON.parse(saved.replaceAll('nil', 'null'));
    // The web has no search step (search is in the chats panel there, not in the menu), and Meldingen comes just
    // before Instellingen, where the bell is in the rail; on iOS the bell is at the top of the menu, after search.
    const iosTargets = JSON.parse(ios.match(/static let targets: \[String\?\] = (\[[\s\S]*?\n    \])/)[1].replaceAll('nil', 'null'));
    assert.deepEqual(iosTargets.slice(2, 4), ['search', 'notifications']);
    // The chat buttons beside the iOS menu are a step of their own there; the web has no such buttons.
    assert.equal(iosTargets[5], 'chats');
    iosValues.splice(5, 1);
    const [bell] = iosValues.splice(2, 2).slice(1);
    iosValues.splice(iosValues.length - 2, 0, bell);
    assert.deepEqual(iosValues, values);
  }
  for (const key of Object.keys(ONBOARDING_MESSAGES)) assert.ok(ios.includes(JSON.stringify(ONBOARDING_MESSAGES[key])), key);
  for (const question of ONBOARDING_STARTER_QUESTIONS) assert.ok(ios.includes(JSON.stringify(question)), question);
});
