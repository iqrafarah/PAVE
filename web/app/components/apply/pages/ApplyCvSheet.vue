<script setup lang="ts">
import type { Component } from 'vue';
import type { ApplyTemplate } from '~/types/apply';
import ApplyCvBlock from './ApplyCvBlock.vue';
import ApplyCvColumn from './ApplyCvColumn.vue';
import ApplyCvCoral from './ApplyCvCoral.vue';
import ApplyCvFrame from './ApplyCvFrame.vue';
import ApplyCvHalo from './ApplyCvHalo.vue';
import ApplyCvLine from './ApplyCvLine.vue';
import ApplyCvNight from './ApplyCvNight.vue';
import ApplyCvPlain from './ApplyCvPlain.vue';
import ApplyCvSage from './ApplyCvSage.vue';
import ApplyCvTilt from './ApplyCvTilt.vue';

// The CV in the chosen design, as one long sheet; ApplyPages cuts it into A4 pages (iOS CVPage).
const LAYOUTS: Record<ApplyTemplate, Component> = {
  plain: ApplyCvPlain,
  frame: ApplyCvFrame,
  line: ApplyCvLine,
  sage: ApplyCvSage,
  night: ApplyCvNight,
  column: ApplyCvColumn,
  block: ApplyCvBlock,
  coral: ApplyCvCoral,
  halo: ApplyCvHalo,
  tilt: ApplyCvTilt,
};

const { draft } = useApplyPage();
</script>

<template>
  <component :is="LAYOUTS[draft.template]" />
</template>
