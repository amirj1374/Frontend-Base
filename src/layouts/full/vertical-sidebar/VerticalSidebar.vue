<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDisplay } from 'vuetify';
import { AppNavPanel, useCustomizerStore } from '@amirjalili1374/ui-kit';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { adaptiveSidebarWidth, DESKTOP_SIDEBAR_BREAKPOINT } from '@/navigation/sidebarWidth';

import LogoDark from '../logo/LogoDark.vue';
import { PerfectScrollbar } from 'vue3-perfect-scrollbar';

const customizer = useCustomizerStore();
const { width: viewportWidth } = useDisplay();
const isMobileDrawer = computed(() => viewportWidth.value < DESKTOP_SIDEBAR_BREAKPOINT);
const isRailMode = computed(() => !isMobileDrawer.value && customizer.mini_sidebar);
// Adaptive width: follows the deepest expanded level (AppNavPanel depth-change), capped by the viewport.
// Vuetify animates the drawer width and v-main padding (and disables both for prefers-reduced-motion).
const navDepth = ref(0);
const drawerWidth = computed(() => adaptiveSidebarWidth(navDepth.value, viewportWidth.value));

function closeMobileDrawer() {
  if (isMobileDrawer.value) customizer.SET_SIDEBAR_DRAWER(false);
}

// Shared, permission-filtered navigation (src/navigation): same source as search and breadcrumbs.
const navigation = useAppNavigation();
</script>

<template>
  <v-navigation-drawer
    :location="customizer.direction === 'rtl' ? 'right' : 'left'"
    :model-value="customizer.Sidebar_drawer"
    @update:model-value="customizer.SET_SIDEBAR_DRAWER"
    elevation="0"
    rail-width="78"
    mobile-breakpoint="lg"
    app
    :width="drawerWidth"
    :temporary="isMobileDrawer"
    :scrim="isMobileDrawer"
    :rail="!isMobileDrawer && customizer.mini_sidebar"
    :class="['rightSidebar', { 'sidebar-closed': !customizer.Sidebar_drawer }]"
  >
    <div class="sidebar-logo pa-5"><LogoDark /></div>
    <PerfectScrollbar class="sidebar-menu-scroll">
      <AppNavPanel
        :index="navigation.index.value"
        :active-id="navigation.activeEntry.value?.id ?? null"
        :rail="isRailMode"
        @navigate="closeMobileDrawer"
        @expand="customizer.SET_MINI_SIDEBAR(false)"
        @depth-change="navDepth = $event"
      />
    </PerfectScrollbar>
    <div v-if="customizer.Sidebar_drawer" class="sidebar-footer pa-4 text-center">
      <v-chip color="inputBorder" size="small">1.0.0</v-chip>
    </div>
  </v-navigation-drawer>
</template>
<style>
.rightSidebar .v-navigation-drawer__content {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.sidebar-logo {
  flex: 0 0 auto;
  text-align: end;
  overflow: hidden;
}
.sidebar-logo .logo,
.sidebar-logo .logo > a {
  display: block;
  width: 133px;
}
[dir='ltr'] .sidebar-logo {
  text-align: start;
}
/* The supplied wordmark puts the symbol at its visual end. In rail mode crop
   toward that symbol, so the compact drawer never exposes only the text. */
.rightSidebar.v-navigation-drawer--rail .sidebar-logo {
  padding-inline: 19px !important;
}
.rightSidebar.v-navigation-drawer--rail .sidebar-logo .logo {
  width: 40px;
  overflow: hidden;
}
.rightSidebar.v-navigation-drawer--rail .sidebar-logo .logo > a {
  width: 133px;
  display: block;
}
[dir='ltr'] .rightSidebar.v-navigation-drawer--rail .sidebar-logo .logo > a {
  transform: translateX(-93px);
}
.sidebar-menu-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden !important;
}
.sidebar-menu-scroll .ps__rail-x {
  display: none !important;
}
.sidebar-menu-scroll .v-list {
  max-width: 100%;
  min-width: 0;
  overflow-x: hidden;
}
.sidebar-footer {
  flex: 0 0 auto;
}
.sidebar-group-title {
  display: block;
  min-width: 0;
  overflow: visible;
  text-overflow: clip;
  white-space: nowrap;
  font-size: 0.82rem;
}

.rightSidebar .sidebar-menu-group > .v-list-item {
  border-radius: 10px;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.rightSidebar .sidebar-menu-group.v-list-group--active > .v-list-item,
.rightSidebar .sidebar-menu-group.v-list-group--open > .v-list-item,
.rightSidebar .sidebar-menu-group > .v-list-item[aria-expanded='true'] {
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.18) !important;
  box-shadow: inset 0 0 0 1px rgba(var(--v-theme-primary), 0.22);
}

.rightSidebar .sidebar-menu-group > .v-list-group__items {
  margin: 3px 0 8px;
  padding: 6px;
  border-radius: 10px;
  background: rgba(var(--v-theme-primary), 0.045);
  box-shadow: inset 0 0 0 1px rgba(var(--v-theme-primary), 0.08);
}

.rightSidebar .sidebar-submenu-item {
  min-height: 38px;
  margin: 2px 0;
  border-radius: 8px;
}

.rightSidebar .sidebar-submenu-item .v-list-item-title {
  font-size: 0.76rem;
  line-height: 1.35;
}

.rightSidebar .sidebar-submenu-item:hover,
.rightSidebar .sidebar-submenu-item.v-list-item--active {
  background: rgba(var(--v-theme-primary), 0.11);
}

@media (max-width: 600px) {
  .rightSidebar {
    border-radius: 18px 0 0 18px;
    box-shadow: -12px 0 34px rgba(22, 28, 45, 0.18) !important;
  }

  .rightSidebar .sidebar-logo {
    min-height: 64px;
    padding: 10px 14px !important;
    border-bottom: 1px solid rgba(var(--v-theme-primary), 0.1);
  }

  .rightSidebar .sidebar-menu-scroll .v-list {
    padding: 10px !important;
  }
  .rightSidebar .v-list-item {
    min-height: 44px;
    margin-bottom: 4px;
    border-radius: 11px;
  }
  .rightSidebar .v-list-group {
    margin-bottom: 5px;
    border-radius: 12px;
  }
  .rightSidebar .sidebar-submenu-item {
    min-height: 40px;
    margin-inline-start: 8px;
    padding-inline: 12px !important;
    background: rgba(var(--v-theme-primary), 0.035);
  }
  .rightSidebar .sidebar-footer {
    padding: 10px !important;
  }
}

/* Completely hide text when sidebar is closed */
.rightSidebar.sidebar-closed .v-list-item-title,
.rightSidebar.sidebar-closed .v-list-item-subtitle,
.rightSidebar.sidebar-closed .v-list-subheader {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
}

/* Also hide when in rail mode */
.rightSidebar.v-navigation-drawer--rail .v-list-item-title,
.rightSidebar.v-navigation-drawer--rail .v-list-item-subtitle,
.rightSidebar.v-navigation-drawer--rail .v-list-subheader {
  display: none !important;
  visibility: hidden !important;
  opacity: 0 !important;
}

/* Rail mode keeps the navigation target centered in the 78px drawer. Vuetify's
   normal prepend/content spacing is useful when expanded, but offsets icons when
   labels are intentionally hidden. */
.rightSidebar.v-navigation-drawer--rail .v-list-item {
  position: relative;
  padding-inline: 0 !important;
}

.rightSidebar.v-navigation-drawer--rail .v-list-item__prepend {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  top: 50%;
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
  margin: 0 !important;
  transform: translateY(-50%);
}

.rightSidebar.v-navigation-drawer--rail .v-list-item__prepend > .v-icon,
.rightSidebar.v-navigation-drawer--rail .v-list-item__prepend > svg {
  margin: 0 !important;
  /* Vuetify anchors the zero-width prepend slot to the RTL edge in rail mode. */
  transform: translateX(-23px) !important;
}

[dir='ltr'] .rightSidebar.v-navigation-drawer--rail .v-list-item__prepend > .v-icon,
[dir='ltr'] .rightSidebar.v-navigation-drawer--rail .v-list-item__prepend > svg {
  transform: translateX(23px) !important;
}

.rightSidebar.v-navigation-drawer--rail .v-list-item__content {
  display: none !important;
}
</style>
