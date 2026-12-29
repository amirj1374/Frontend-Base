<script setup lang="ts">
import { ref } from 'vue';
import { AppCommandPalette, AppHeader, AppNavMenuBar, AppNavSearch } from '@amirjalili1374/ui-kit/layout';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { useCustomerInfoStore } from '@/stores/customerInfo';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { messages } from '@/messages';
// Icon Imports
import { IconBell, IconSearch, IconSettings } from '@tabler/icons-vue';

// dropdown imports
import NotificationDD from './NotificationDD.vue';
import ProfileDD from './ProfileDD.vue';

const customizer = useCustomizerStore();
const customerInfo = useCustomerInfoStore();
const navigation = useAppNavigation();
// Desktop: always-visible AppNavSearch (Ctrl/Cmd+K focuses it). Mobile: compact icon → palette dialog;
// AppNavSearch emits request-palette when Ctrl+K is pressed while it is hidden.
const paletteOpen = ref(false);
</script>

<template>
  <AppHeader
    :menuOrientation="customizer.menuOrientation"
    :miniSidebar="customizer.mini_sidebar"
    :userInfoLoaded="customerInfo.isUserInfoLoaded"
    :sidebarDrawer="customizer.Customizer_drawer"
    :onToggleMiniSidebar="() => customizer.SET_MINI_SIDEBAR(!customizer.mini_sidebar)"
    :onToggleCustomizer="() => customizer.SET_CUSTOMIZER_DRAWER(!customizer.Customizer_drawer)"
    :onToggleSidebarDrawer="() => customizer.SET_SIDEBAR_DRAWER()"
  >
    <!-- Horizontal orientation (lg and up): cascading menubar over the same permission-filtered index as the
         sidebar. Below lg the menubar is hidden and the header's drawer button opens the sidebar drawer. -->
    <template #navigation>
      <AppNavMenuBar
        v-if="customizer.menuOrientation === 'horizontal'"
        class="hidden-md-and-down"
        :index="navigation.index.value"
        :active-id="navigation.activeEntry.value?.id ?? null"
      />
    </template>

    <template #notifications>
      <AppNavSearch
        class="d-none d-md-block mx-3"
        :index="navigation.index.value"
        :history="navigation.history.value"
        @request-palette="paletteOpen = true"
      />
      <v-btn
        icon
        class="d-md-none header-action-search ms-3"
        rounded="sm"
        size="small"
        variant="flat"
        :aria-label="messages.navigation.searchMenus"
        :title="messages.navigation.searchMenus"
        data-test="open-command-palette"
        @click="paletteOpen = true"
      >
        <IconSearch stroke-width="1.5" size="20" />
      </v-btn>
      <v-menu :close-on-content-click="false">
        <template v-slot:activator="{ props }">
          <v-btn icon class="header-action-notification mx-3" rounded="sm" size="small" variant="flat" v-bind="props">
            <IconBell stroke-width="1.5" size="22" />
          </v-btn>
        </template>
        <v-sheet rounded="md" width="330" elevation="12">
          <NotificationDD />
        </v-sheet>
      </v-menu>
    </template>

    <template #profile>
      <v-menu :close-on-content-click="false">
        <template v-slot:activator="{ props }">
          <v-btn
            icon
            class="text-primary mx-3"
            color="lightprimary"
            variant="flat"
            rounded="sm"
            size="small"
            :aria-label="messages.profile.settings"
            :title="messages.profile.settings"
            v-bind="props"
          >
            <IconSettings stroke-width="1.5" size="22" />
          </v-btn>
        </template>
        <v-sheet rounded="md" width="330" elevation="12">
          <ProfileDD />
        </v-sheet>
      </v-menu>
    </template>
  </AppHeader>
  <AppCommandPalette v-model="paletteOpen" :index="navigation.index.value" :history="navigation.history.value" />
</template>

<style scoped src="@/layouts/full/vertical-header/VerticalHeader.css"></style>
