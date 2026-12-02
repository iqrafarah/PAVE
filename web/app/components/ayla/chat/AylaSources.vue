<script setup lang="ts">
// The pages an answer Ayla looked up comes from (iOS AylaSources), under the answer: open one to check it yourself.
const props = defineProps<{
  sources: { title: string; url: string }[];
}>();

const titleId = useId();
const shown = computed(() => props.sources.map((source) => ({ ...source, site: sourceSite(source.url) })));
</script>

<template>
  <section :aria-labelledby="titleId" class="flex flex-col gap-2">
    <h2 :id="titleId" class="text-sm font-medium text-muted">{{ AYLA_SOURCES_TITLE }}</h2>
    <ul class="flex flex-wrap gap-2">
      <li v-for="source in shown" :key="source.url" class="min-w-0 max-w-full">
        <a
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
          :title="source.title"
          class="inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full bg-tint px-3.5 text-sm font-medium text-heading hover:bg-brand/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <PaveAssetIcon name="IconGlobeEuropeAfricaSolid" class="size-4 text-brand" />
          <span translate="no" class="truncate">{{ source.site }}</span>
          <span class="sr-only">: {{ source.title }} ({{ EDUCATION_OPENS_NEW_TAB }})</span>
        </a>
      </li>
    </ul>
  </section>
</template>
