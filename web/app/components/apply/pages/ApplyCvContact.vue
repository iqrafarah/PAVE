<script setup lang="ts">
import type { ApplyPageIconName } from '~/utils/apply/applyIcons';

// E-mail, phone and city, each with its icon: stacked in a side column, or in one row. While editing, an empty phone or
// city shows what goes there; on paper it is left out.
const props = defineProps<{ isRow?: boolean; onDark?: boolean; iconColor?: string }>();

const { cv, isEditing } = useApplyPage();

const lines = computed(() => {
  const all: { icon: ApplyPageIconName; text: string; hint: string }[] = [
    { icon: 'envelope', text: cv.value.email, hint: '' },
    { icon: 'phone', text: cv.value.phone, hint: APPLY_PHONE },
    { icon: 'mapPin', text: cv.value.city, hint: APPLY_CITY },
  ];
  return all.flatMap((line) => {
    if (line.text) return [{ icon: line.icon, text: line.text, isHint: false }];
    return isEditing.value && line.hint ? [{ icon: line.icon, text: line.hint, isHint: true }] : [];
  });
});

const iconStyle = computed(() => ({ color: props.iconColor ?? (props.onDark ? 'rgb(255 255 255 / 0.85)' : 'var(--ap-accent)') }));
function textStyle(isHint: boolean) {
  if (props.onDark) return { color: `rgb(255 255 255 / ${isHint ? 0.55 : 0.9})` };
  return { color: isHint ? 'var(--ap-muted)' : 'var(--ap-ink)', opacity: isHint ? 0.75 : 1 };
}
</script>

<template>
  <div class="flex min-w-0" :class="isRow ? 'flex-wrap items-center gap-x-[14px] gap-y-[4px]' : 'flex-col items-start gap-[7px]'">
    <span v-for="line in lines" :key="line.icon" class="flex min-w-0 max-w-full items-center gap-[6px]">
      <ApplyPageIcon :name="line.icon" :size="10" :style="iconStyle" />
      <span class="min-w-0 break-words text-[8.5px]" :class="{ italic: line.isHint }" :style="textStyle(line.isHint)" :translate="line.isHint ? undefined : 'no'">{{ line.text }}</span>
    </span>
  </div>
</template>
