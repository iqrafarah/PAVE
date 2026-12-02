<script setup lang="ts">
// Under the work, as in the Ayla chat: her latest sentence above the tray, and in the tray the name of the task with
// either the choices of this step as buttons or the field to ask her something about the draft that is open.
const props = defineProps<{
  task: string;
  // Her newest sentence, or what she is doing now.
  line: string | null;
  isBusy?: boolean;
  // The choices of this step; with none, the field shows.
  choices?: { id: string; label: string; isMain?: boolean; isDisabled?: boolean }[];
  // Quick things to ask, sent as if they were typed.
  suggestions?: string[];
  note?: string;
}>();

const emit = defineEmits<{ choose: [id: string]; ask: [text: string] }>();

const text = ref('');
const fieldId = useId();

function send() {
  const asked = text.value.trim();
  if (!asked || props.isBusy) return;
  text.value = '';
  emit('ask', asked);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  send();
}
</script>

<template>
  <div class="flex w-full shrink-0 flex-col items-center gap-2 px-3 pb-3 pt-1">
    <div v-if="line" class="flex max-h-24 w-full max-w-135 gap-2 overflow-y-auto rounded-bubble bg-tint px-4.5 py-3" role="status">
      <AylaSlashIcon :blocks="4" class="mt-0.5 h-4 w-2.5" :class="isBusy ? 'animate-pulse motion-reduce:animate-none' : ''" />
      <p class="min-w-0 flex-1 whitespace-pre-wrap break-words text-xs font-semibold text-brand">
        <span class="sr-only">{{ AYLA_NAME }}:</span>
        {{ line }}
      </p>
    </div>

    <ul v-if="suggestions?.length && !choices?.length" class="flex w-full max-w-152 flex-wrap justify-center gap-1.5">
      <li v-for="suggestion in suggestions" :key="suggestion">
        <button
          type="button"
          :disabled="isBusy"
          class="min-h-8 rounded-full border border-card-line bg-white px-3 text-xs font-semibold text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
          @click="emit('ask', suggestion)"
        >
          {{ suggestion }}
        </button>
      </li>
    </ul>

    <AylaTray>
      <template #strip>
        <span class="flex items-center gap-1.75 font-heading text-xs font-semibold text-heading">
          <PaveAssetIcon name="IconDocumentTextSolid" class="size-5 text-brand" />
          {{ task }}
        </span>
      </template>
      <div v-if="choices?.length" role="group" :aria-label="task" class="flex flex-wrap gap-1.25">
        <button
          v-for="choice in choices"
          :key="choice.id"
          type="button"
          :disabled="choice.isDisabled"
          :class="choice.isMain ? 'bg-brand text-white hover:bg-ink' : 'bg-white text-heading hover:bg-surface'"
          class="min-h-13.25 min-w-0 flex-[1_1_8rem] text-balance break-words rounded-composer px-4 py-2 text-sm/tight font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          @click="emit('choose', choice.id)"
        >
          {{ choice.label }}
        </button>
      </div>
      <form v-else class="flex min-h-13.25 items-center gap-3 rounded-composer bg-white py-2 pl-4.5 pr-2.75" @submit.prevent="send">
        <AylaSlashIcon :blocks="4" class="h-4.25 w-2.75" />
        <label :for="fieldId" class="sr-only">{{ APPLY_ASK_LABEL }}</label>
        <textarea
          :id="fieldId"
          v-model="text"
          rows="1"
          maxlength="400"
          :placeholder="APPLY_ASK_PLACEHOLDER"
          :title="APPLY_ASK_HINT"
          class="max-h-24 min-h-7 min-w-0 flex-1 resize-none bg-transparent py-1 text-sm font-medium text-heading placeholder:text-subtle focus:outline-none"
          @keydown="onKeydown"
        />
        <button
          type="submit"
          :disabled="!text.trim() || isBusy"
          :aria-label="APPLY_ASK_SEND"
          :title="APPLY_ASK_SEND"
          class="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40"
        >
          <PaveAssetIcon name="IconSend" class="h-4 w-3.25" />
        </button>
      </form>
    </AylaTray>
    <p v-if="note" class="max-w-152 text-center text-xs text-subtle">{{ note }}</p>
  </div>
</template>
