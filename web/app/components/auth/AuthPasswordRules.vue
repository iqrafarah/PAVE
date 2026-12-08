<script setup lang="ts">
import type { PasswordRule } from '~/utils/auth/passwordRules';

// Every rule is shown, calmly, before you type. Once you type (or try to send the form), a missing rule stands out
// in red and bold, and a rule you already meet steps back in grey with a check.
const props = defineProps<{
  id: string;
  rules: PasswordRule[];
  isStarted: boolean;
  showsErrors?: boolean;
}>();

const isMarkingMissing = computed(() => props.isStarted || props.showsErrors);

function getRuleClass(rule: PasswordRule) {
  if (!isMarkingMissing.value) return 'text-ink';
  return rule.isMet ? 'text-muted' : 'font-semibold text-danger';
}
</script>

<template>
  <div :id="id" class="mt-4 rounded-xl bg-tint p-4 text-sm text-ink">
    <ul class="space-y-1">
      <li v-for="rule in rules" :key="rule.label" class="flex items-center gap-2" :class="getRuleClass(rule)">
        <AuthCheckIcon :is-checked="rule.isMet" :is-missing="isMarkingMissing" />
        <span>{{ rule.label }}</span>
        <span v-if="isMarkingMissing" class="sr-only">
          ({{ rule.isMet ? REQUIREMENT_MET_LABEL : REQUIREMENT_MISSING_LABEL }})
        </span>
      </li>
    </ul>
  </div>
</template>
