<script setup lang="ts">
// The vault inside Ayla's screen (Figma 1209:55066 and 1209:53998): the chats on the left, the vault in the middle
// and the chatbox with "Kluis" at the bottom. A question asked here, or a chat picked in the list, stays on this page
// (?chat=<id> in the address), so you keep talking with Ayla while the vault is open. What the vault does follows iOS
// (VaultScreen).
definePageMeta({ showsChats: true });
useHead({ title: `${VAULT_TITLE} - PAVE` });

useScreenChat();
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <!-- The vault always shows, also while you chat. The title scrolls away with the vault; the folders then stay on top. -->
    <AylaChatView screen="vault">
      <template #empty>
        <VaultLibrary>
          <template #header>
            <LayoutPageHeader :title="VAULT_TITLE" />
          </template>
        </VaultLibrary>
      </template>
    </AylaChatView>
  </div>
</template>
