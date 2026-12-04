import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import { computed, ref } from 'vue';
import { advanceOnboarding, AYLA_CHAT_ONBOARDING_STEPS, ONBOARDING_MESSAGES, ONBOARDING_OVERVIEW_STEPS, ONBOARDING_STARTER_QUESTIONS, ONBOARDING_STEPS, readOnboardingProgress } from '../app/utils/ayla/aylaOnboarding.ts';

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

test('Yes starts at welcome, resumes its local step, goes back and completes fourteen steps', () => {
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

test('the appended AYLA step resumes normally without reopening an earlier completed tour', () => {
  const completed = device({ storage: new Map([['pave-onboarding:ravi', JSON.stringify({ version: 1, status: 'completed', step: 5 })]]) });
  completed.onboarding.load();
  assert.equal(completed.onboarding.isTourActive.value, false);
  assert.equal(completed.onboarding.canInvite.value, false);
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 1, status: 'inProgress', step: 5 })]]);
  const current = device({ storage });
  current.onboarding.load();
  assert.equal(ONBOARDING_STEPS[current.onboarding.state.value.progress.step].target, 'settings');
  current.onboarding.next();
  assert.equal(ONBOARDING_STEPS[current.onboarding.state.value.progress.step].target, 'notifications');
  current.onboarding.next();
  assert.equal(current.onboarding.state.value.progress.step, 13);
  assert.equal(current.onboarding.isTourActive.value, true);
  const reload = device({ storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.step, 13);
  reload.onboarding.previous();
  assert.equal(reload.onboarding.state.value.progress.step, 12);
  reload.onboarding.next();
  reload.onboarding.next();
  assert.equal(reload.onboarding.state.value.progress.status, 'completed');
});

test('Vacancies is between Vault and Plan, and the new step survives reload without shifting', () => {
  const { onboarding, storage } = device();
  invite(onboarding);
  onboarding.accept();
  for (let step = 0; step < 6; step++) onboarding.next();
  assert.equal(ONBOARDING_STEPS[onboarding.state.value.progress.step].target, 'vault');
  onboarding.next();
  assert.equal(ONBOARDING_STEPS[onboarding.state.value.progress.step].target, 'vacancies');
  const reload = device({ storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.step, 7);
  reload.onboarding.previous();
  assert.equal(reload.onboarding.state.value.progress.step, 6);
  reload.onboarding.next();
  reload.onboarding.next();
  assert.equal(ONBOARDING_STEPS[reload.onboarding.state.value.progress.step].target, 'plan');
});

test('Messages stays between Plan and Profile after migrating an earlier tour', () => {
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 3, status: 'inProgress', step: 4 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(ONBOARDING_STEPS[onboarding.state.value.progress.step].target, 'plan');
  onboarding.next();
  assert.equal(onboarding.state.value.progress.step, 9);
  assert.equal(ONBOARDING_STEPS[9].target, 'messages');
  const reload = device({ storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.step, 9);
  reload.onboarding.previous();
  assert.equal(reload.onboarding.state.value.progress.step, 8);
  reload.onboarding.next();
  reload.onboarding.next();
  assert.equal(ONBOARDING_STEPS[reload.onboarding.state.value.progress.step].target, 'profile');
});

test('earlier progress resumes at the same destination and migrates only once', () => {
  for (const [version, expected] of [[1, [0, 1, 6, 8, 10, 11, 13]], [2, [0, 1, 6, 7, 8, 10, 11, 13]], [3, [0, 1, 6, 7, 8, 9, 10, 11, 13]], [4, [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 13]], [5, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13]]]) {
    expected.forEach((currentStep, step) => {
      const saved = readOnboardingProgress({ version, status: 'inProgress', step });
      assert.equal(saved.version, 6);
      assert.equal(saved.step, currentStep);
      assert.deepEqual(readOnboardingProgress(JSON.parse(JSON.stringify(saved))), saved);
    });
  }
  assert.equal(readOnboardingProgress({ version: 1, status: 'completed', step: 7 }), null);
  assert.equal(readOnboardingProgress({ version: 2, status: 'completed', step: 8 }), null);
  assert.equal(readOnboardingProgress({ version: 3, status: 'completed', step: 9 }), null);
  assert.equal(readOnboardingProgress({ version: 4, status: 'completed', step: 12 }), null);
  assert.equal(readOnboardingProgress({ version: 5, status: 'completed', step: 13 }), null);
});

test('the basic web tour includes all four chat explanations immediately after AYLA', () => {
  const { onboarding, storage } = device();
  invite(onboarding);
  onboarding.accept();
  onboarding.next();
  for (const explanation of AYLA_CHAT_ONBOARDING_STEPS) {
    onboarding.next();
    const step = ONBOARDING_STEPS[onboarding.state.value.progress.step];
    assert.deepEqual(step, { ...explanation, page: '/' });
    const reload = device({ storage });
    reload.onboarding.load();
    assert.equal(reload.onboarding.state.value.progress.step, onboarding.state.value.progress.step);
    assert.equal(reload.onboarding.state.value.progress.version, 6);
  }
  onboarding.next();
  assert.equal(ONBOARDING_STEPS[onboarding.state.value.progress.step].target, 'vault');
});

test('shortcuts are step five, between the composer and history explanations', () => {
  assert.equal(ONBOARDING_STEPS[3].target, 'ayla-composer');
  assert.equal(ONBOARDING_STEPS[4].target, 'ayla-shortcuts');
  assert.equal(ONBOARDING_STEPS[4].page, '/');
  assert.equal(ONBOARDING_STEPS[5].target, 'ayla-history');
  assert.match(ONBOARDING_STEPS[4].text, /Kluis, Plan of Profiel/);
});

test('Notifications follows Settings, resumes after reload and precedes the final AYLA step', () => {
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 6, status: 'inProgress', step: 11 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(ONBOARDING_STEPS[onboarding.state.value.progress.step].target, 'settings');
  onboarding.next();
  assert.equal(onboarding.state.value.progress.step, 12);
  assert.equal(ONBOARDING_STEPS[12].target, 'notifications');
  const reload = device({ storage });
  reload.onboarding.load();
  assert.equal(reload.onboarding.state.value.progress.step, 12);
  reload.onboarding.previous();
  assert.equal(ONBOARDING_STEPS[reload.onboarding.state.value.progress.step].target, 'settings');
  reload.onboarding.next();
  reload.onboarding.next();
  assert.equal(reload.onboarding.state.value.progress.step, 13);
  assert.equal(ONBOARDING_STEPS[13].title, 'Beginnen met Ayla');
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
  for (const step of [-1, ONBOARDING_STEPS.length, 1.5, '2']) assert.equal(readOnboardingProgress({ version: 6, status: 'inProgress', step }), null);
  const storage = new Map([['pave-onboarding:ravi', JSON.stringify({ version: 7, status: 'completed', step: 5 })]]);
  const { onboarding } = device({ storage });
  onboarding.load();
  assert.equal(onboarding.canInvite.value, false);
  assert.equal(onboarding.isTourActive.value, false);
  assert.equal(onboarding.accept(), false);
  assert.equal(onboarding.restart(), false);
  assert.equal(onboarding.state.value.problem, ONBOARDING_MESSAGES.loadFailed);
});

test('all fourteen steps, their order, targets, starter questions and invitation match iOS', () => {
  const ios = readFileSync(new URL('../../ios/PAVE/Features/Onboarding/OnboardingMessages.swift', import.meta.url), 'utf8');
  for (const [field, values] of [
    ['titles', ONBOARDING_STEPS.map((step) => step.title)],
    ['descriptions', ONBOARDING_STEPS.map((step) => step.text)],
    ['targets', ONBOARDING_STEPS.map((step) => step.target)],
  ]) {
    const saved = ios.match(new RegExp(`static let ${field}(?:: \\[String\\?\\])? = (\\[[\\s\\S]*?\\])`))[1];
    assert.deepEqual(JSON.parse(saved.replaceAll('nil', 'null')), values);
  }
  assert.equal(ONBOARDING_OVERVIEW_STEPS.length, 9);
  assert.equal(ONBOARDING_STEPS.length, 14);
  assert.equal(ONBOARDING_STARTER_QUESTIONS.length, 3);
  for (const question of ONBOARDING_STARTER_QUESTIONS) assert.ok(ios.includes(JSON.stringify(question)));
  for (const key of Object.keys(ONBOARDING_MESSAGES)) assert.ok(ios.includes(JSON.stringify(ONBOARDING_MESSAGES[key])));
});
