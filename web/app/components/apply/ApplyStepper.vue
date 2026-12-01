<script setup lang="ts">
// Where a new application is: the design, what goes in, writing (iOS PaveStepper with ApplyMessages.steps).
defineProps<{ current: number }>();
</script>

<template>
  <ol class="mx-auto flex w-full max-w-140 items-center gap-2 text-xs font-semibold">
    <li v-for="(step, index) in APPLY_STEPS" :key="step" :aria-current="index === current ? 'step' : undefined" class="flex min-w-0 flex-1 flex-col gap-1.5">
      <span :class="index <= current ? 'bg-brand' : 'bg-step-todo'" class="h-1 rounded-full" aria-hidden="true" />
      <span :class="index <= current ? 'text-brand' : 'text-subtle'" class="truncate">{{ index + 1 }}. {{ step }}</span>
    </li>
  </ol>
</template>
