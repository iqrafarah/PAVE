<script setup lang="ts">
// What Ayla should stress in the profile and the letter: a few words of your own, with what the vacancy asks for and
// you have as quick picks (iOS ApplicationFocusField).
const studio = useApplicationStudio();

const text = computed({
  get: () => studio.draft.value?.focus ?? '',
  set: (value: string) => studio.setFocus(value),
});
/** What fits between you and the vacancy, as a start. */
const suggestions = computed(() => {
  const seen = new Set<string>();
  return (studio.draft.value?.vacancy.matches ?? [])
    .map((link) => link.skill)
    .filter((skill) => skill && !seen.has(skill.toLowerCase()) && seen.add(skill.toLowerCase()))
    .slice(0, 4);
});

const parts = () => text.value.split(',').map((part) => part.trim()).filter(Boolean);
const has = (suggestion: string) => parts().some((part) => part.toLowerCase() === suggestion.toLowerCase());

function toggle(suggestion: string) {
  const next = has(suggestion) ? parts().filter((part) => part.toLowerCase() !== suggestion.toLowerCase()) : [...parts(), suggestion];
  text.value = next.join(', ');
}
</script>

<template>
  <div class="flex flex-col gap-2.5">
    <ApplyField v-model="text" :label="APPLY_FOCUS" :placeholder="APPLY_FOCUS_PROMPT" :note="APPLY_FOCUS_HINT" :maxlength="200" @blur="studio.settle()" />
    <div v-if="suggestions.length" class="flex flex-wrap gap-2">
      <button v-for="suggestion in suggestions" :key="suggestion" type="button" :aria-pressed="has(suggestion)" :class="applyChip(has(suggestion))" @click="toggle(suggestion)">{{ suggestion }}</button>
    </div>
  </div>
</template>
