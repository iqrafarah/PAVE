import type { HomeShortcutId } from '~/utils/ayla/homeShortcuts';
import { HOME_SHORTCUTS, normaliseHomeShortcuts } from '~/utils/ayla/homeShortcuts';

interface HomeShortcutsAccount {
  userId: string | null;
  isLoaded: boolean;
  // False until profiles.home_shortcuts exists (migration 20261205120000): the choice then stays in this browser.
  canSave: boolean;
  problem: string | null;
}

// One write at a time, each with the latest choice, so a slow earlier save never overwrites a later one.
let saving: Promise<void> = Promise.resolve();

/**
 * Which shortcuts stand under Ayla on the home screen (Instellingen › Weergave). Kept in the account
 * (profiles.home_shortcuts), so every browser and the iPhone show the same, and in a cookie, so the server already
 * builds the home screen with them and nothing jumps when the page loads.
 */
export function useHomeShortcuts() {
  const supabase = useUntypedSupabase();
  const user = useSupabaseUser();
  const cookie = useCookie<HomeShortcutId[] | null>('pave-home-shortcuts', {
    default: () => null,
    maxAge: 365 * 86_400,
    sameSite: 'lax',
    secure: !import.meta.dev,
  });
  const account = useState<HomeShortcutsAccount>('pave-home-shortcuts-account', () => ({
    userId: null,
    isLoaded: false,
    canSave: false,
    problem: null,
  }));

  const chosenIds = computed(() => normaliseHomeShortcuts(cookie.value ?? undefined));
  const shortcuts = computed(() => HOME_SHORTCUTS.filter((shortcut) => chosenIds.value.includes(shortcut.id)));

  /** The account's choice wins, also over one made earlier in this browser by someone else who used it. */
  async function load() {
    const userId = user.value?.sub;
    if (!userId || (account.value.userId === userId && account.value.isLoaded)) return;
    // The whole own row, so this also works before the column exists.
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (user.value?.sub !== userId) return;
    if (error || !data) {
      account.value = { userId, isLoaded: false, canSave: false, problem: PERSONAL_SYNC_LOAD_FAILED };
      return;
    }
    const canSave = 'home_shortcuts' in data;
    account.value = { userId, isLoaded: true, canSave, problem: null };
    if (canSave) cookie.value = data.home_shortcuts === null ? null : normaliseHomeShortcuts(data.home_shortcuts);
  }

  function isChosen(id: HomeShortcutId) {
    return chosenIds.value.includes(id);
  }

  function setChosen(id: HomeShortcutId, isOn: boolean) {
    const others = chosenIds.value.filter((chosen) => chosen !== id);
    cookie.value = normaliseHomeShortcuts(isOn ? [...others, id] : others);
    // A failed save (no connection) must not stop the ones after it.
    saving = saving.then(save).catch(() => {
      account.value.problem = PERSONAL_SYNC_FAILED;
    });
    return saving;
  }

  async function save() {
    if (!account.value.isLoaded) await load();
    const userId = account.value.userId;
    if (!userId || !account.value.canSave) return;
    const { data, error } = await supabase
      .from('profiles')
      .update({ home_shortcuts: chosenIds.value })
      .eq('id', userId)
      .select('id');
    // The choice keeps working here; it only did not reach the account.
    account.value.problem = error || !data?.length ? PERSONAL_SYNC_FAILED : null;
  }

  return { shortcuts, account, load, isChosen, setChosen };
}
