<script setup lang="ts">
const props = defineProps<{
  id: string;
  error?: string;
}>();

const email = defineModel<string>({ required: true });

const errorId = computed(() => `${props.id}-error`);
</script>

<template>
  <div>
    <label :for="id" class="block text-sm font-medium text-ink">E-mailadres</label>
    <input
      :id="id"
      v-model="email"
      type="email"
      required
      autocomplete="email"
      placeholder="E-mailadres"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? errorId : undefined"
      :class="error ? 'border-danger focus-visible:outline-danger' : 'border-line focus-visible:outline-brand'"
      class="mt-2 h-13 w-full rounded-lg border px-3.5 text-base text-ink placeholder:text-muted focus-visible:outline-2"
    />
    <p v-if="error" :id="errorId" role="alert" class="mt-2 flex items-center gap-1.5 text-sm text-danger">
      <PaveAssetIcon name="IconExclamationCircle" class="size-4" />
      {{ error }}
    </p>
  </div>
</template>
