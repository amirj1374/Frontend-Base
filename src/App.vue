<template>
  <RouterView></RouterView>
  <!-- The single application-level blocking loader (docs/development/LOADING.md). -->
  <AppBlockingLoader :theme="customizer.actTheme" :font="customizer.fontTheme" />
</template>

<script setup lang="ts">
import { watch } from 'vue';
import vuetify from '@/plugins/vuetify';
import { RouterView, useRoute } from 'vue-router';
import { messages } from '@/messages';
import { ROUTE_NAMES } from '@/router/names';
import { useCustomizerStore, useUiKit } from '@amirjalili1374/ui-kit/runtime';
import AppBlockingLoader from '@/components/loading/AppBlockingLoader.vue';
import { useAuthStore } from '@/stores/auth';
import { runtimeConfig } from '@/config/runtime';
import { api } from '@/services/api';
import { CustomizerInitializer } from '@/theme/CustomizerInitializer';

const customizer = useCustomizerStore();
const auth = useAuthStore();
const initializer = new CustomizerInitializer(customizer);
watch(
  [() => auth.isAuthenticated, () => auth.claims?.sub],
  ([authenticated], _, onCleanup) => {
    if (!authenticated) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    const read = runtimeConfig.authMode === 'demo' ? undefined : () => api.user.getUserInfo(controller.signal);
    void initializer.load(controller.signal, read);
  },
  { immediate: true }
);

// Dialogs reset local defaults. Keep the application defaults in sync with UI Kit.
watch(
  () => [customizer.textFieldVariant, customizer.uiDensity] as const,
  ([variant, density]) => {
    const defaults = vuetify.defaults.value;
    if (!defaults) return;
    for (const component of ['VTextField', 'VSelect', 'VAutocomplete', 'VCombobox', 'VTextarea']) {
      defaults[component] = { ...defaults[component], variant, density };
    }
  },
  { immediate: true }
);
const uiKit = useUiKit();
const route = useRoute();

watch(
  () => route.name,
  (name) => {
    if (name === ROUTE_NAMES.forbidden) document.title = messages.errors.forbidden;
    if (name === ROUTE_NAMES.notFound) document.title = messages.errors.notFound;
  },
  { immediate: true, flush: 'post' }
);

// Frontend-Base is a Persian-only application. This is the single owner of the
// document language and layout direction for every layout (including blank and
// error pages). A persisted `language: 'en'` preference is normalized back to
// Persian so UI Kit components never switch to English messages.
watch(
  () => [customizer.language, customizer.direction] as const,
  ([language, direction]) => {
    if (language !== 'fa') customizer.SET_LANGUAGE('fa');
    document.documentElement.lang = 'fa';
    document.documentElement.dir = direction;
    uiKit.update({ locale: 'fa-IR', direction });
  },
  { immediate: true }
);
</script>
