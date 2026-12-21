<script setup lang="ts">
// DEVELOPMENT ONLY: placeholder page for the navigation stress fixture (no business data).
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { messages } from '@/messages';

const navigation = useAppNavigation();
</script>

<template>
  <v-card class="pa-6" data-test="nav-fixture-page">
    <h1 class="text-h5 mb-2">{{ navigation.activeEntry.value?.title ?? messages.navigation.fixturePageTitle }}</h1>
    <p class="mb-2" data-test="nav-fixture-path">{{ navigation.activeEntry.value?.pathTitles.join(' / ') }}</p>
    <v-alert type="info" variant="tonal" density="compact">{{ messages.navigation.fixturePageNote }}</v-alert>
  </v-card>
</template>
