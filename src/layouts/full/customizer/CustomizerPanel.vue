<script setup lang="ts">
import { AppCustomizer, type CustomizerThemeOption } from '@amirjalili1374/ui-kit/layout';
import { api } from '@/services/api';
import { computed, ref } from 'vue';
import { formatMessage, messages } from '@/messages';

import { useTheme } from 'vuetify';
import { palettes } from '@/theme/palettes';

const theme = useTheme();
const colors = computed<CustomizerThemeOption[]>(() =>
  palettes.map(([light, dark]) => {
    const { primary, secondary } = (theme.current.value.dark ? dark : light).colors;
    return { themeName: light.name, primary: primary!, secondary: secondary! };
  })
);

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
  <AppCustomizer :colors="colors" @save="saveCustomizer" />
  <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="2500">{{ snackbarMessage }}</v-snackbar>
</template>

<style src="@/layouts/full/customizer/CustomizerPanel.css"></style>
