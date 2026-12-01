<script setup lang="ts">
// The profile photo on a page, round or in a rounded square, or nothing when there is none.
const props = withDefaults(defineProps<{ size?: number; radius?: number; ring?: string; ringWidth?: number }>(), {
  size: 96,
  radius: undefined,
  ring: 'transparent',
  ringWidth: 4,
});

const { photo } = useApplyPage();
const style = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  borderRadius: props.radius === undefined ? '50%' : `${props.radius}px`,
  boxShadow: `0 0 0 ${props.ringWidth / 2}px ${props.ring}`,
}));
</script>

<template>
  <img v-if="photo" :src="photo" alt="" class="shrink-0 object-cover" :style="style" />
</template>
