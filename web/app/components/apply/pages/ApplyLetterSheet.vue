<script setup lang="ts">
// The motivation letter with the letterhead of the chosen design, so it belongs with the CV, as one long sheet;
// ApplyPages cuts it into A4 pages (iOS LetterPage).
const { draft, cv, isEditing } = useApplyPage();

const letter = computed(() => draft.value.letter);
const template = computed(() => draft.value.template);
const name = computed(() => cv.value.name || ' ');
const place = computed(() => [draft.value.vacancy.company, draft.value.vacancy.city].filter(Boolean).join(', '));
const today = applyLetterDate(new Date());
/** Room on the left for the band of Salie and the line of Lijn. */
const leading = computed(() => {
  if (template.value === 'sage') return 66;
  if (template.value === 'line') return 70;
  return template.value === 'frame' || template.value === 'halo' ? 64 : 52;
});
// An empty paragraph shows its hint while editing, so it can be chosen; it is left out on paper.
const paragraphs = computed(() => letter.value.paragraphs.map((paragraph, index) => ({ paragraph, index })).filter(({ paragraph }) => isEditing.value || paragraph.text));
const usesSerifSignature = computed(() => template.value === 'sage' || template.value === 'frame');
</script>

<template>
  <div class="flex flex-col">
    <div v-if="template === 'night' || template === 'column'" class="ap-bg-dark relative flex flex-col gap-[8px] px-[52px] py-[28px]">
      <span translate="no" class="ap-f-display break-words text-white" :class="template === 'column' ? 'text-[22px] font-black uppercase tracking-[2px]' : 'text-[24px] font-extrabold'">{{ name }}</span>
      <ApplyCvContact is-row on-dark icon-color="var(--ap-accent)" />
      <span class="ap-bg-accent absolute inset-x-0 bottom-0 h-[4px]" />
    </div>
    <div v-else-if="template === 'frame'" class="flex flex-col items-center gap-[8px] px-[64px] pt-[54px] text-center">
      <span translate="no" class="ap-f-display ap-c-ink break-words text-[28px] font-normal tracking-[0.6px]">{{ name }}</span>
      <ApplyCvContact is-row icon-color="var(--ap-muted)" class="justify-center" />
      <span class="ap-bg-ink mt-[12px] h-[0.6px] w-full opacity-85" />
    </div>
    <div v-else-if="template === 'coral'" class="relative isolate flex flex-col gap-[6px] px-[52px] pt-[54px]">
      <span class="ap-bg-tint absolute right-[-90px] top-[-110px] -z-10 size-[220px] rounded-full" />
      <span class="ap-bg-accent absolute right-[60px] top-[80px] -z-10 size-[80px] rounded-full opacity-85" />
      <span translate="no" class="ap-f-display ap-c-dark break-words text-[28px] font-extrabold">{{ name }}</span>
      <ApplyCvContact is-row />
    </div>
    <div v-else-if="template === 'plain'" class="flex flex-col gap-[6px] px-[52px] pt-[54px]">
      <span translate="no" class="ap-f-display ap-c-ink break-words text-[24px] font-bold">{{ name }}</span>
      <ApplyCvContact is-row icon-color="var(--ap-muted)" />
      <span class="ap-bg-ink mt-[12px] h-[1.2px]" />
    </div>
    <div v-else-if="template === 'block'" class="px-[28px] pb-[14px] pt-[28px]">
      <div class="ap-bg-accent flex flex-col justify-center gap-[8px] rounded-[18px] px-[22px]" :style="{ height: `${APPLY_LETTER_BLOCK_HEADER}px` }">
        <span translate="no" class="ap-f-display break-words text-[24px] font-extrabold text-white">{{ name }}</span>
        <ApplyCvContact is-row on-dark />
      </div>
    </div>
    <div v-else-if="template === 'halo'" class="relative isolate flex flex-col items-center gap-[8px] pt-[30px] text-center">
      <span class="ap-bg-tint absolute inset-x-0 top-0 -z-10 h-[76px]" />
      <div class="relative flex size-[64px] items-center justify-center" aria-hidden="true">
        <span class="ap-ring absolute inset-0 rounded-full opacity-15" />
        <span class="ap-ring absolute inset-[9px] rounded-full opacity-30" />
        <span class="absolute inset-[18px] rounded-full ap-bg-white" />
        <span class="ap-ring absolute inset-[18px] rounded-full opacity-70" style="border-width: 1.5px" />
        <span class="ap-bg-accent relative size-[7px] rounded-full" />
      </div>
      <span translate="no" class="ap-f-display ap-c-dark break-words text-[20px] font-light uppercase tracking-[4.5px]">{{ name }}</span>
      <ApplyCvContact is-row class="justify-center" />
      <div class="flex items-center gap-[6px] pt-[8px]">
        <span class="ap-bg-accent h-[0.8px] w-[40px] opacity-40" />
        <span class="ap-bg-accent size-[4px] rounded-full" />
        <span class="ap-bg-accent h-[0.8px] w-[40px] opacity-40" />
      </div>
    </div>
    <div v-else-if="template === 'tilt'" class="relative h-[128px]">
      <span class="ap-bg-accent ap-slant absolute inset-x-0 top-0 h-[128px]" />
      <span class="ap-bg-dark ap-slant absolute inset-x-0 top-0 h-[120px]" />
      <div class="relative flex flex-col gap-[8px] px-[52px] pt-[36px]">
        <span translate="no" class="ap-f-display break-words text-[24px] font-black uppercase tracking-[1px] text-white">{{ name }}</span>
        <ApplyCvContact is-row on-dark icon-color="var(--ap-tint)" />
      </div>
    </div>
    <div v-else class="flex flex-col items-start gap-[8px] pr-[56px] pt-[54px]" :style="{ paddingLeft: `${leading}px` }">
      <span translate="no" class="ap-f-display ap-c-ink break-words text-[26px]" :class="template === 'sage' ? 'font-normal' : 'font-bold'">{{ name }}</span>
      <ApplyCvContact is-row />
      <span class="ap-bg-accent mt-[8px] h-[2.5px] w-[36px] rounded-full" />
    </div>

    <div data-page-region class="flex flex-col gap-[14px] py-[30px] pr-[56px]" :style="{ paddingLeft: `${leading}px` }">
      <div data-page-block class="ap-c-ink flex flex-col gap-[2px] text-[9.5px]">
        <span translate="no" class="font-semibold">{{ place }}</span>
        <span translate="no" class="ap-c-muted">{{ today }}</span>
      </div>
      <span data-page-block data-page-keep class="ap-f-heading pt-[8px] text-[11px] font-semibold" :class="template === 'frame' ? 'ap-c-ink' : 'ap-c-accent'">
        {{ applyLetterSubject(draft.vacancy, applyIsOpenApplication(draft.vacancy)) }}
      </span>
      <ApplyPageBlock :block="{ kind: 'salutation' }" :label="APPLY_SALUTATION">
        <p translate="no" class="ap-c-ink min-h-[12px] break-words text-[10px]">{{ letter.salutation }}</p>
      </ApplyPageBlock>
      <ApplyPageBlock v-for="{ paragraph, index } in paragraphs" :key="paragraph.id" :block="{ kind: 'paragraph', id: paragraph.id }" :label="`${APPLY_PARAGRAPH} ${index + 1}`">
        <p class="whitespace-pre-line break-words text-[10px] leading-[1.6]" :class="paragraph.text ? 'ap-c-ink' : 'ap-c-muted italic'" :translate="paragraph.text ? 'no' : undefined">{{ paragraph.text || applyParagraphHint(index) }}</p>
      </ApplyPageBlock>
      <ApplyPageBlock :block="{ kind: 'closing' }" :label="APPLY_CLOSING_LINE" class="mt-[6px]">
        <div class="ap-c-ink flex flex-col gap-[20px]">
          <span translate="no" class="text-[10px]">{{ letter.closing }}</span>
          <span translate="no" :class="usesSerifSignature ? 'ap-f-display text-[15px] font-normal' : 'text-[10.5px] font-semibold'">{{ letter.signature || cv.name }}</span>
        </div>
      </ApplyPageBlock>
    </div>
  </div>
</template>
