<script setup lang="ts">
import type { TextSize, ThemeId } from '~/utils/settings/appearance';
import type { PaveFontStyle } from '~/composables/settings/useFontStyle';

useHead({
  title: `${PERSONAL_TITLE} - PAVE`,
  // The readable typeface, so its "Aa" below shows what you would get.
  link: [{ key: 'pave-readable-font', rel: 'stylesheet', href: READABLE_FONT_HREF }],
});
const personal = usePersonalisation();
const { mode } = useDisplayMode();
const { style: fontStyle } = useFontStyle();
const fontChoice = computed({
  get: () => fontStyle.value as string,
  set: (value: string) => (fontStyle.value = value as PaveFontStyle),
});
// "Aa" in each typeface, so you see what you choose before you choose it (iOS FontStyleGlyph).
const FONT_SAMPLES: Record<PaveFontStyle, string> = {
  pave: '"Sora", "Inter", sans-serif',
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Varela Round", system-ui, sans-serif',
  serif: 'ui-serif, "New York", Georgia, "Times New Roman", serif',
  readable: '"Atkinson Hyperlegible", system-ui, sans-serif',
};
const AUTO_ICON = 'M12 3a9 9 0 1 0 0 18V3Z M12 3v18';
const sync = computed(() => personal.sync.value);
const syncMessage = computed(() => {
  if (sync.value.isLoading) return PERSONAL_SYNC_LOADING;
  if (sync.value.isSaving) return PERSONAL_SYNC_SAVING;
  return sync.value.canSave ? PERSONAL_SYNCED : PERSONAL_DEVICE_NOTE;
});
const ids = { theme: useId(), view: useId(), size: useId(), mode: useId(), font: useId() };
const TEXT_SIZE_ICONS: Record<TextSize, string> = { small: 'h-3 w-2.75', normal: 'h-4 w-3.5', large: 'h-5 w-4.5' };
const theme = computed({
  get: () => personal.state.value.theme,
  set: (value: ThemeId) => personal.set({ theme: value }),
});
const vaultView = computed({
  get: () => personal.state.value.isVaultGrid ? 'grid' : 'list',
  set: (value: string) => personal.set({ isVaultGrid: value === 'grid' }),
});
const textSize = computed({
  get: () => personal.state.value.textSize,
  set: (value: string) => personal.set({ textSize: value as TextSize }),
});
const reduceMotion = computed({
  get: () => personal.state.value.reduceMotion,
  set: (value: boolean) => personal.set({ reduceMotion: value }, { save: false }),
});
function setCustomColor(color: string) {
  personal.set({ theme: 'custom', customColor: color }, { save: false });
}

const heading = 'text-sm font-semibold text-heading';
const section = 'flex flex-col gap-2.5 rounded-pill bg-white p-3';
onMounted(personal.load);
</script>

<template>
  <!-- The same order as iOS (SettingsAppearanceScreen): colour, light or dark, vault view, typeface, text size, motion. -->
  <SettingsPage :title="PERSONAL_TITLE" wide>
    <section :aria-labelledby="ids.theme" :class="section">
      <h2 :id="ids.theme" :class="heading">{{ PERSONAL_THEME }}</h2>
      <SettingsThemePicker v-model="theme" :custom-color="personal.state.value.customColor" @custom="setCustomColor" @commit="personal.saveAccount()" />
    </section>

    <section :aria-labelledby="ids.mode" :class="section">
      <h2 :id="ids.mode" :class="heading">{{ PERSONAL_DISPLAY_MODE }}</h2>
      <div role="radiogroup" :aria-labelledby="ids.mode" class="flex flex-wrap gap-2.5 [&>*]:flex-1">
        <SettingsChoice v-model="mode" name="pave-display-mode" value="auto" :label="PERSONAL_DISPLAY_AUTO">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="size-6"><circle cx="12" cy="12" r="9" /><path :d="AUTO_ICON" fill="currentColor" /></svg>
        </SettingsChoice>
        <SettingsChoice v-model="mode" name="pave-display-mode" value="light" :label="PERSONAL_DISPLAY_LIGHT">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="size-6"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></svg>
        </SettingsChoice>
        <SettingsChoice v-model="mode" name="pave-display-mode" value="dark" :label="PERSONAL_DISPLAY_DARK">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="size-6"><path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z" /></svg>
        </SettingsChoice>
      </div>
      <p class="text-xs/normal text-subtle">
        <template v-if="mode === 'auto'">{{ PERSONAL_DISPLAY_AUTO_HINT }}{{ ' ' }}</template>{{ sync.supportsDisplayMode ? PERSONAL_DISPLAY_SYNCED : PERSONAL_DISPLAY_LOCAL }}
      </p>
    </section>

    <section :aria-labelledby="ids.view" :class="section">
      <h2 :id="ids.view" :class="heading">{{ PERSONAL_VAULT_VIEW }}</h2>
      <div role="radiogroup" :aria-labelledby="ids.view" class="flex flex-wrap gap-2.5 [&>*]:flex-1">
        <SettingsChoice v-model="vaultView" name="pave-vault-view" value="list" :label="PERSONAL_VIEW_LIST">
          <VaultIcon src="/images/settings/list.svg" class="size-6" />
        </SettingsChoice>
        <SettingsChoice v-model="vaultView" name="pave-vault-view" value="grid" :label="PERSONAL_VIEW_GRID">
          <VaultIcon src="/images/settings/grid.svg" class="size-6" />
        </SettingsChoice>
      </div>
      <p class="text-xs/normal text-subtle">{{ PERSONAL_VAULT_HINT }}</p>
    </section>

    <section :aria-labelledby="ids.font" :class="section">
      <h2 :id="ids.font" :class="heading">{{ FONT_STYLE_TITLE }}</h2>
      <div role="radiogroup" :aria-labelledby="ids.font" class="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-2.5">
        <SettingsChoice
          v-for="option in PAVE_FONT_STYLES"
          :key="option"
          v-model="fontChoice"
          name="pave-font-style"
          :value="option"
          :label="FONT_STYLE_NAMES[option]"
        >
          <span :style="{ fontFamily: FONT_SAMPLES[option] }" class="text-[1.0625rem] font-semibold leading-none" translate="no">Aa</span>
        </SettingsChoice>
      </div>
      <p class="text-xs/normal text-subtle">{{ FONT_STYLE_HINT }}</p>
    </section>

    <section :aria-labelledby="ids.size" :class="section">
      <h2 :id="ids.size" :class="heading">{{ PERSONAL_TEXT_SIZE }}</h2>
      <div role="radiogroup" :aria-labelledby="ids.size" class="flex flex-wrap gap-2.5 [&>*]:flex-1">
        <SettingsChoice
          v-for="option in PERSONAL_TEXT_SIZES"
          :key="option.id"
          v-model="textSize"
          name="pave-text-size"
          :value="option.id"
          :label="option.name"
        >
          <span class="flex w-4.5 justify-center"><LayoutAylaGlyph :class="TEXT_SIZE_ICONS[option.id]" /></span>
        </SettingsChoice>
      </div>
    </section>
    <SettingsSwitchCard v-model="reduceMotion" :title="PERSONAL_REDUCE_MOTION" :explanation="PERSONAL_REDUCE_MOTION_HINT" />
    <p v-if="!sync.problem" role="status" class="px-2 text-xs/normal text-subtle">{{ syncMessage }}</p>
    <div v-if="sync.problem" class="flex flex-col gap-2 px-2">
      <p role="alert" class="text-sm text-danger">{{ sync.problem }}</p>
      <button type="button" :disabled="sync.isLoading || sync.isSaving" class="min-h-11 self-start rounded-lg px-3 text-sm font-semibold text-brand hover:bg-tint focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60" @click="personal.saveAccount()">{{ DEVICES_RETRY }}</button>
    </div>
    <p v-if="personal.storageProblem.value" role="status" class="px-2 text-xs/normal text-subtle">{{ personal.storageProblem.value }}</p>
  </SettingsPage>
</template>
