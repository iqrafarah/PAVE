<script setup lang="ts">
import { useAylaOnboarding } from '~/composables/ayla/useAylaOnboarding';
import { ONBOARDING_MESSAGES } from '~/utils/ayla/aylaOnboarding';
import AylaQuestionBubble from '~/components/ayla/chat/AylaQuestionBubble.vue';

const onboarding = useAylaOnboarding();
const ownsInvitation = ref(false);
const choices = [{ id: 'yes', label: ONBOARDING_MESSAGES.yes }, { id: 'no', label: ONBOARDING_MESSAGES.no }];

onMounted(() => { ownsInvitation.value = onboarding.showInvitation(); });
onBeforeUnmount(() => { if (ownsInvitation.value) onboarding.dismissInvitation(); });
</script>

<template>
  <div v-if="ownsInvitation && onboarding.isInvited.value" class="flex w-full max-w-152 flex-col items-center gap-2.5">
    <div role="status" class="w-full max-w-135">
      <AylaQuestionBubble :text="ONBOARDING_MESSAGES.invitation" />
    </div>
    <AylaChoiceBar :question="ONBOARDING_MESSAGES.invitation" :choices="choices" @choose="$event === ONBOARDING_MESSAGES.yes ? onboarding.accept() : onboarding.decline()" />
  </div>
</template>
