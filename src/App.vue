<template>
  <RouterView></RouterView>
  <!-- The single application-level blocking loader (docs/development/LOADING.md). -->
  <AppBlockingLoader />
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { RouterView } from 'vue-router';
import { useCustomizerStore, useUiKit } from '@amirjalili1374/ui-kit';
import AppBlockingLoader from '@/components/loading/AppBlockingLoader.vue';

const customizer = useCustomizerStore();
const uiKit = useUiKit();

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
