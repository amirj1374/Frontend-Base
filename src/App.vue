<template>
  <RouterView></RouterView>
  <!-- The single application-level blocking loader (docs/development/LOADING.md). -->
  <AppBlockingLoader :theme="customizer.actTheme" :font="customizer.fontTheme" />
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { messages } from '@/messages';
import { ROUTE_NAMES } from '@/router/names';
import { useCustomizerStore, useUiKit } from '@amirjalili1374/ui-kit/runtime';
import AppBlockingLoader from '@/components/loading/AppBlockingLoader.vue';

const customizer = useCustomizerStore();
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
