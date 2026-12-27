<script setup lang="ts">
import { AppCustomizer } from '@amirjalili1374/ui-kit';
import { api } from '@/services/api';
import { ref } from 'vue';
import { formatMessage, messages } from '@/messages';

// Frontend-Base is Persian-only: the UI Kit's `suggest-language-change` event is
// intentionally not handled, so changing layout direction never offers English.
const snackbar = ref(false);
const snackbarMessage = ref('');
const snackbarColor = ref('success');

/** Consumer adapter: UI Kit emits the whole preference string; only this app owns its API URL. */
async function saveCustomizer(payload: string) {
  try {
    const response = await api.user.setCustomizer(payload);
    const echoedPayload = response?.data?.received;
    snackbarMessage.value = echoedPayload
      ? formatMessage(messages.common.sentPayload, { payload: echoedPayload })
      : messages.common.saveSuccess;
    snackbarColor.value = 'success';
  } catch {
    snackbarMessage.value = messages.common.saveError;
    snackbarColor.value = 'error';
  } finally {
    snackbar.value = true;
  }
}
</script>

<template>
  <AppCustomizer @save="saveCustomizer" />
  <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="2500">{{ snackbarMessage }}</v-snackbar>
</template>

<style src="@/layouts/full/customizer/CustomizerPanel.css"></style>
