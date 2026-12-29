<script setup lang="ts">
import { AppCustomizer, type CustomizerThemeOption } from '@amirjalili1374/ui-kit/layout';
import { api } from '@/services/api';
import { ref } from 'vue';
import { formatMessage, messages } from '@/messages';

import { LapisCopperTheme } from '@/theme/lightThemes/LapisCopperTheme';
import { JadePlumTheme } from '@/theme/lightThemes/JadePlumTheme';

// AppCustomizer forwards colors to its root AppCustomizerPanel. Keep the existing swatches in their original order.
const colors: CustomizerThemeOption[] = [
  { themeName: 'ModernTheme', primary: '#6366f1', secondary: '#8b5cf6' },
  { themeName: 'PurpleTheme', primary: '#1e88e5', secondary: '#5e35b1' },
  { themeName: 'SteelTealGreen', primary: '#607D8B', secondary: '#009688' },
  { themeName: 'OrangeTheme', primary: '#C77E23', secondary: '#16595A' },
  { themeName: 'TealTheme', primary: '#00695C', secondary: '#4DB6AC' },
  { themeName: 'SilverTheme', primary: '#64748b', secondary: '#94a3b8' },
  { themeName: 'RedTheme', primary: '#203461', secondary: '#EC407A' },
  { themeName: 'NavyGoldTheme', primary: '#d1a407', secondary: '#001F54' },
  { themeName: 'FutureBlueTheme', primary: '#00A6FF', secondary: '#64748B' },
  { themeName: 'ObsidianMintTheme', primary: '#14B8A6', secondary: '#334155' },
  { themeName: 'SaffronOliveTheme', primary: '#C2410C', secondary: '#4D7C0F' },
  { themeName: 'SandRoseTheme', primary: '#BE5C75', secondary: '#C2A878' },
  { themeName: 'TerracottaMossTheme', primary: '#B45309', secondary: '#4D5D3D' },
  { themeName: 'MulberryLimeTheme', primary: '#8E3A59', secondary: '#84A52B' },
  { themeName: 'CottonCandyMagentaTheme', primary: '#D946EF', secondary: '#06B6D4' },
  { themeName: 'GoldenLuxuryTheme', primary: '#D4AF37', secondary: '#C9A227' },
  ...[LapisCopperTheme, JadePlumTheme].map(({ name, colors }) => ({
    themeName: name,
    primary: colors.primary!,
    secondary: colors.secondary!
  }))
];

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
