<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import { ONBOARDING_MESSAGES } from '~/utils/ayla/aylaOnboarding';
import { PAGE_ONBOARDING_MESSAGES } from '~/utils/ayla/aylaPageOnboarding';

definePageMeta({ showsChats: true });
useScreenChat();
useHead({ title: `${SETTINGS_TITLE} - PAVE` });

const account = useAccount();
const onboarding = useAylaOnboarding();
const pageOnboarding = useAylaPageOnboarding();
const restartConfirm = useTemplateRef<{ open: () => void }>('restartConfirm');
const personal = usePersonalisation();
const memory = useAylaMemory();
const retention = useAylaChatRetention();
const dataHeadingId = useId();
// The chosen Verval beside the row, as on iOS; nothing before it is known.
const retentionSummary = computed(() =>
  retention.state.value.status === 'ready' ? getRetentionPeriod(retention.state.value.retention.chatExpiry.days) : undefined,
);
const generalHeadingId = useId();
const alerts = useNotificationAlerts();
const language = useLanguage();
const languageName = computed(() => languageInfo(language.state.value.language).nativeName);
const alertsSummary = computed(() => (alerts.isEnabled.value ? SETTINGS_ON : SETTINGS_OFF));
const aylaHeadingId = useId();
const themeName = computed(() => personal.state.value.theme === 'custom'
  ? PERSONAL_CUSTOM_COLOR
  : PERSONAL_THEMES.find((theme) => theme.id === personal.state.value.theme)?.name);
const memorySummary = computed(() => {
  const summary = getMemorySummary(memory.state.value.status, memory.state.value.isEnabled, memory.state.value.notes.length);
  return summary.length <= 22 ? summary : undefined;
});

function restartOnboarding() {
  if (onboarding.restart()) pageOnboarding.reset();
}

onMounted(() => {
  personal.load();
  account.load();
  if (memory.state.value.status === 'idle') memory.load();
  retention.load();
});
</script>

<template>
  <div data-page-tour="settings" data-page-tour-ready="true" class="relative flex min-h-0 flex-1 flex-col">
    <AylaChatView screen="settings">
      <template #empty>
        <!-- Nothing is added to this page, so on a wide screen (two columns) it stands still; one column on a phone still scrolls. -->
        <div class="min-h-0 flex-1 overflow-y-auto bg-surface pb-[var(--ayla-float-height,10rem)] lg:overflow-hidden lg:pb-0">
          <LayoutPageHeader :title="SETTINGS_TITLE" />
          <!-- As wide as the vault: your account across the top, the groups beside each other on a wide screen. -->
          <div class="px-4 sm:px-13.25">
            <div class="mx-auto flex w-full max-w-240 flex-col gap-5 pt-6">
              <NuxtLink data-page-onboarding="settings-account" :to="SETTINGS_ACCOUNT_PATH" class="flex items-center gap-4 rounded-2xl border border-card-line bg-white p-4 hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                <SettingsAccountBadge :name="account.state.value.fullName" :avatar-url="account.state.value.avatarUrl" size="large" />
                <span class="flex min-w-0 flex-1 flex-col gap-0.75">
                  <span class="truncate font-heading text-xl font-semibold text-heading">{{ account.state.value.fullName ?? SETTINGS_YOUR_ACCOUNT }}</span>
                  <span class="truncate text-sm text-subtle">{{ account.state.value.email ?? SETTINGS_ACCOUNT_SUBTITLE }}</span>
                </span>
                <PaveAssetIcon name="IconChevronRightSolid" class="size-5 text-brand" />
              </NuxtLink>

              <div class="grid items-start gap-6 lg:grid-cols-2">
                <section data-page-onboarding="settings-general" :aria-labelledby="generalHeadingId" class="flex flex-col gap-3">
                  <SettingsSectionTitle :id="generalHeadingId" :title="SETTINGS_GENERAL" />
                  <SettingsGroup>
                    <SettingsRow :to="SETTINGS_APPEARANCE_PATH" :title="PERSONAL_TITLE" icon="IconPaintBrushSolid" :value="themeName" />
                    <SettingsRow :to="SETTINGS_LANGUAGE_PATH" :title="LANGUAGE_TITLE" icon="IconGlobeEuropeAfricaSolid" :value="languageName" is-value-name />
                    <SettingsRow :to="SETTINGS_NOTIFICATIONS_PATH" :title="ALERTS_SETTINGS_TITLE" icon="IconBellSolid" :value="alertsSummary" />
                    <SettingsRow :to="DEVICES_PATH" :title="DEVICES_TITLE" icon="IconDevicePhoneMobileSolid" />
                    <SettingsRow :title="ONBOARDING_MESSAGES.restart" icon="IconArrowPathSolid" :disabled="!onboarding.state.value.isReady" aria-haspopup="dialog" @click="restartConfirm?.open()" />
                  </SettingsGroup>
                </section>
                <div class="flex flex-col gap-6">
                  <section data-page-onboarding="settings-privacy" :aria-labelledby="aylaHeadingId" class="flex flex-col gap-3">
                    <SettingsSectionTitle :id="aylaHeadingId" :title="SETTINGS_AYLA_PRIVACY" />
                    <SettingsGroup>
                      <SettingsRow :to="SETTINGS_AYLA_PATH" :title="SETTINGS_AYLA" icon="IconChatBubbleLeftEllipsisSolid" :value="memorySummary" />
                      <SettingsRow :to="SETTINGS_PRIVACY_PATH" :title="SETTINGS_PRIVACY" icon="IconShieldCheckSolid" />
                    </SettingsGroup>
                  </section>
                  <section :aria-labelledby="dataHeadingId" class="flex flex-col gap-3">
                    <SettingsSectionTitle :id="dataHeadingId" :title="RETENTION_SECTION" />
                    <SettingsGroup>
                      <SettingsRow :to="SETTINGS_DATA_PATH" :title="RETENTION_TITLE" icon="IconClockSolid" :value="retentionSummary" />
                      <SettingsRow :to="SETTINGS_ARCHIVE_PATH" :title="RETENTION_ARCHIVE_TITLE" icon="IconArchiveBoxSolid" />
                    </SettingsGroup>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </AylaChatView>
    <LayoutConfirmSheet
      ref="restartConfirm"
      :title="ONBOARDING_MESSAGES.restartQuestion"
      :message="`${ONBOARDING_MESSAGES.restartExplanation} ${PAGE_ONBOARDING_MESSAGES.restartNote}`"
      :confirm-label="ONBOARDING_MESSAGES.restartConfirm"
      is-calm
      @confirm="restartOnboarding"
    />
  </div>
</template>
