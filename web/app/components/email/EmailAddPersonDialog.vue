<script setup lang="ts">
import type { EmailAddress } from '#shared/types/email';

// "Iemand toevoegen" to a conversation (iOS EmailAddPersonSheet): type an address or pick someone you have mailed. They
// go in Cc on your next reply.
const props = defineProps<{
  /** Already on the conversation: not suggested again. */
  excluded: string[];
}>();

const isOpen = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ add: [person: EmailAddress] }>();

const email = useEmail();
const typed = ref('');
const inputId = useId();

const typedAddress = computed<EmailAddress | null>(() => {
  const address = typed.value.trim().toLowerCase();
  return /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(address) ? { name: null, address } : null;
});
const suggestions = computed(() => {
  const query = typed.value.trim().toLowerCase();
  const excluded = new Set(props.excluded.map((address) => address.toLowerCase()));
  return email.state.value.people
    .filter((person) => !excluded.has(person.address.toLowerCase()))
    .filter((person) => !query || person.address.includes(query) || (person.name ?? '').toLowerCase().includes(query))
    .slice(0, 6);
});

watch(isOpen, (open) => {
  if (open) typed.value = '';
});

function add(person: EmailAddress | null) {
  if (!person) return;
  emit('add', person);
  isOpen.value = false;
}
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="EMAIL_ADD_PERSON" width="narrow">
    <form id="email-add-person" class="flex flex-col gap-1.5 pb-2" @submit.prevent="add(typedAddress)">
      <div class="overflow-hidden rounded-xl border border-card-line bg-white">
        <label :for="inputId" class="sr-only">{{ EMAIL_ADDRESS }}</label>
        <input
          :id="inputId"
          v-model="typed"
          type="email"
          inputmode="email"
          autocomplete="off"
          :placeholder="EMAIL_ADD_PERSON_PLACEHOLDER"
          class="h-12 w-full bg-transparent px-4 text-base text-heading outline-none placeholder:text-subtle focus:bg-surface"
        />
        <ul v-if="suggestions.length" class="divide-y divide-card-line border-t border-card-line">
          <li v-for="person in suggestions" :key="person.address">
            <button type="button" class="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface focus-visible:bg-surface focus-visible:outline-none" @click="add(person)">
              <EmailAvatar :person="person" :size="32" />
              <span class="flex min-w-0 flex-col">
                <span translate="no" class="truncate text-sm font-medium text-heading">{{ displayName(person) }}</span>
                <span translate="no" class="truncate text-xs text-subtle">{{ person.address }}</span>
              </span>
            </button>
          </li>
        </ul>
      </div>
      <p class="px-1 text-[0.8125rem] text-subtle">{{ EMAIL_ADD_PERSON_NOTE }}</p>
    </form>
    <template #footer>
      <button
        type="submit"
        form="email-add-person"
        :disabled="!typedAddress"
        class="min-h-11 w-full rounded-field bg-brand px-4 text-base font-medium text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {{ EMAIL_ADD }}
      </button>
    </template>
  </VaultSheet>
</template>
