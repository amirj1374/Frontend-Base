<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppCommandPalette, AppHeader, AppNavSearch, useCustomizerStore } from '@amirjalili1374/ui-kit';
import { useCustomerInfoStore } from '@/stores/customerInfo';
import { navIndexToMenu, useAppNavigation } from '@/navigation/useAppNavigation';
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

// Horizontal orientation shows the same permission-filtered tree as the sidebar.
const headerMenu = computed(() => (customizer.menuOrientation === 'horizontal' ? navIndexToMenu(navigation.index.value) : []));
</script>

<template>
  <AppHeader
    :menuOrientation="customizer.menuOrientation"
    :miniSidebar="customizer.mini_sidebar"
    :userInfoLoaded="customerInfo.isUserInfoLoaded"
    :sidebarDrawer="customizer.Customizer_drawer"
    :headerMenu="headerMenu"
    :onToggleMiniSidebar="() => customizer.SET_MINI_SIDEBAR(!customizer.mini_sidebar)"
    :onToggleCustomizer="() => customizer.SET_CUSTOMIZER_DRAWER(!customizer.Customizer_drawer)"
    :onToggleSidebarDrawer="() => customizer.SET_SIDEBAR_DRAWER()"
  >
    <template #notifications>
      <AppNavSearch
        class="d-none d-md-block mx-3"
        :index="navigation.index.value"
        :history="navigation.history.value"
        @request-palette="paletteOpen = true"
      />
      <v-btn
        icon
        class="d-md-none text-secondary ms-3"
        color="lightsecondary"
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
          <v-btn icon class="text-secondary mx-3" color="lightsecondary" rounded="sm" size="small" variant="flat" v-bind="props">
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
          <v-btn class="profileBtn text-primary" color="lightprimary" variant="flat" rounded="pill" v-bind="props">
            <IconSettings stroke-width="2" />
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
