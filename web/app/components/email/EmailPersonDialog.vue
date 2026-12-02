<script setup lang="ts">
import type { EmailAddress, EmailAttachment, EmailMessage } from '#shared/types/email';

// "Info", as tapping the name in a conversation on iOS (EmailPersonScreen): who it is, the photos and files you sent each
// other, and your other conversations with them. For a group: everyone in it (each opens their own info) and what was
// shared there.
const props = defineProps<{
  person: EmailAddress | null;
  /** Set for a conversation with several people. */
  groupThreadId?: string | null;
}>();

const isOpen = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ openThread: [threadId: string] }>();

const email = useEmail();
const isLoading = ref(true);
/** A member of the group, opened from the list of people. */
const member = ref<EmailAddress | null>(null);

const group = computed(() => (!member.value && props.groupThreadId ? email.threadById(props.groupThreadId) : null));
const shown = computed(() => member.value ?? props.person);
const threads = computed(() => (group.value ? [group.value] : shown.value ? email.threadsWith(shown.value.address) : []));

interface Shared {
  message: EmailMessage;
  file: EmailAttachment;
}
const shared = computed<Shared[]>(() =>
  threads.value
    .flatMap((thread) => thread.messages.flatMap((message) => (email.state.value.bodies[message.id]?.attachments ?? []).map((file) => ({ message, file }))))
    .sort((a, b) => b.message.date.localeCompare(a.message.date)),
);
const photos = computed(() => shared.value.filter((entry) => isPhoto(entry.file)));
const files = computed(() => shared.value.filter((entry) => !isPhoto(entry.file)));

function urlOf(entry: Shared) {
  return email.attachmentUrl(entry.message, entry.file.index);
}

// Photos and files are only known once a conversation's messages are loaded.
async function loadShared() {
  isLoading.value = true;
  for (const thread of threads.value.slice(0, 10)) await email.loadBodies(thread);
  isLoading.value = false;
}

watch(isOpen, (open) => {
  if (!open) return;
  member.value = null;
  loadShared();
});
watch(member, (person) => {
  if (person) loadShared();
});

function openThread(threadId: string) {
  isOpen.value = false;
  emit('openThread', threadId);
}

const sectionTitle = 'px-1 pb-1.5 text-[0.8125rem] text-subtle';
const card = 'overflow-hidden rounded-xl border border-card-line bg-white';
</script>

<template>
  <VaultSheet v-model:open="isOpen" :title="EMAIL_INFO" width="narrow">
    <div v-if="shown" class="flex flex-col gap-6 pb-2">
      <button v-if="member" type="button" class="-mb-3 self-start text-sm font-medium text-brand hover:underline" @click="member = null">
        ‹ {{ EMAIL_PEOPLE }}
      </button>

      <header v-if="group" class="flex flex-col items-center gap-2 text-center">
        <EmailAvatarStack :people="participants(group)" :size="72" />
        <h3 translate="no" class="text-lg font-semibold text-heading">{{ participantNames(group) }}</h3>
        <p class="text-sm text-subtle">{{ EMAIL_PEOPLE_COUNT(participants(group).length) }}</p>
      </header>
      <header v-else class="flex flex-col items-center gap-2 text-center">
        <EmailAvatar :person="shown" :size="88" />
        <h3 translate="no" class="text-lg font-semibold text-heading">{{ displayName(shown) }}</h3>
        <p translate="no" class="select-text text-sm text-subtle">{{ shown.address }}</p>
      </header>

      <section v-if="group">
        <h4 :class="sectionTitle">{{ EMAIL_PEOPLE }}</h4>
        <ul :class="card" class="divide-y divide-card-line">
          <li v-for="person in participants(group)" :key="person.address">
            <button type="button" class="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface focus-visible:bg-surface focus-visible:outline-none" @click="member = person">
              <EmailAvatar :person="person" :size="36" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span translate="no" class="truncate text-sm font-medium text-heading">{{ displayName(person) }}</span>
                <span translate="no" class="truncate text-xs text-subtle">{{ person.address }}</span>
              </span>
              <PaveAssetIcon name="IconChevronRightSolid" class="size-3 text-subtle" />
            </button>
          </li>
        </ul>
      </section>

      <section>
        <h4 :class="sectionTitle">{{ EMAIL_PHOTOS }}</h4>
        <p v-if="!photos.length" :class="card" class="px-3.5 py-3 text-sm text-subtle">{{ isLoading ? EMAIL_PHOTOS_LOADING : EMAIL_NO_PHOTOS }}</p>
        <ul v-else class="grid grid-cols-3 gap-0.75 overflow-hidden rounded-xl">
          <li v-for="entry in photos" :key="`${entry.message.id}-${entry.file.index}`">
            <a :href="urlOf(entry)" target="_blank" rel="noopener" class="block aspect-square focus-visible:outline-2 focus-visible:outline-brand">
              <img :src="urlOf(entry)" :alt="EMAIL_PHOTO(entry.file.name)" loading="lazy" class="size-full bg-surface object-cover" />
            </a>
          </li>
        </ul>
      </section>

      <section>
        <h4 :class="sectionTitle">{{ EMAIL_FILES }}</h4>
        <p v-if="!files.length" :class="card" class="px-3.5 py-3 text-sm text-subtle">{{ isLoading ? EMAIL_FILES_LOADING : EMAIL_NO_FILES }}</p>
        <ul v-else :class="card" class="divide-y divide-card-line">
          <li v-for="entry in files" :key="`${entry.message.id}-${entry.file.index}`">
            <a
              :href="urlOf(entry)"
              :download="entry.file.name"
              class="flex items-center gap-3 px-3.5 py-2.5 hover:bg-surface focus-visible:bg-surface focus-visible:outline-none"
            >
              <PaveAssetIcon name="IconDocumentTextSolid" class="size-5 shrink-0 text-brand" />
              <span class="flex min-w-0 flex-col">
                <span translate="no" class="truncate text-sm font-medium text-heading">{{ entry.file.name }}</span>
                <span translate="no" class="truncate text-xs text-subtle">
                  {{ entry.message.isFromMe ? EMAIL_YOU : displayName(entry.message.from) }} · {{ messageTime(entry.message.date) }}
                </span>
              </span>
            </a>
          </li>
        </ul>
      </section>

      <section v-if="!group && threads.length">
        <h4 :class="sectionTitle">{{ EMAIL_CONVERSATIONS }}</h4>
        <ul :class="card" class="divide-y divide-card-line">
          <li v-for="thread in threads" :key="thread.id">
            <button type="button" class="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-surface focus-visible:bg-surface focus-visible:outline-none" @click="openThread(thread.id)">
              <span class="flex min-w-0 flex-1 flex-col">
                <span translate="no" class="truncate text-sm font-medium text-heading">{{ threadSubject(thread) || EMAIL_KIND_TITLE }}</span>
                <span class="text-xs text-subtle">{{ messageTime(latestMessage(thread)?.date ?? '') }}</span>
              </span>
              <PaveAssetIcon name="IconChevronRightSolid" class="size-3 text-subtle" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  </VaultSheet>
</template>
