<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { AppNavPanel } from '@amirjalili1374/ui-kit/layout';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { adaptiveSidebarWidth, DESKTOP_SIDEBAR_BREAKPOINT, sidebarRailWidth } from '@/navigation/sidebarWidth';

import LogoDark from '../logo/LogoDark.vue';
import { PerfectScrollbar } from 'vue3-perfect-scrollbar';

const customizer = useCustomizerStore();
const { width: viewportWidth } = useDisplay();
const isMobileDrawer = computed(() => viewportWidth.value < DESKTOP_SIDEBAR_BREAKPOINT);
const isRailMode = computed(() => !isMobileDrawer.value && customizer.mini_sidebar);
// Adaptive width: follows the deepest expanded level (AppNavPanel depth-change), capped by the viewport.
// Vuetify animates the drawer width and v-main padding (and disables both for prefers-reduced-motion).
const navDepth = ref(0);
const drawerWidth = computed(() => adaptiveSidebarWidth(navDepth.value, viewportWidth.value, customizer.surfaceStyle));

function closeMobileDrawer() {
  if (isMobileDrawer.value) customizer.SET_SIDEBAR_DRAWER(false);
}

// Shared, permission-filtered navigation (src/navigation): same source as search and breadcrumbs.
const navigation = useAppNavigation();
const treeContainer = ref<HTMLElement | null>(null);
const activePath = ref('');
const pathPoints = ref<{ x: number; y: number }[]>([]);
let observer: MutationObserver | undefined;
let resizeObserver: ResizeObserver | undefined;

function updateActivePath() {
  const container = treeContainer.value;
  if (!container || isRailMode.value) {
    activePath.value = '';
    pathPoints.value = [];
    return;
  }
  const bounds = container.getBoundingClientRect();
  const items = Array.from(container.querySelectorAll<HTMLElement>('[data-nav-id]'));
  const points = navigation.trail.value.map((entry) => {
    const item = items.find((element) => element.dataset.navId === entry.id);
    if (!item) return null;
    const rect = item.getBoundingClientRect();
    return {
      x: customizer.direction === 'rtl' ? rect.right - bounds.left : rect.left - bounds.left,
      y: rect.top - bounds.top + rect.height / 2
    };
  });
  if (points.length < 2 || points.some((point) => !point)) {
    activePath.value = '';
    pathPoints.value = [];
    return;
  }
  const visible = points.filter((point): point is { x: number; y: number } => point !== null);
  pathPoints.value = visible;
  activePath.value = visible.slice(1).reduce((path, point, index) => {
    const previous = visible[index];
    const radius = Math.min(6, Math.abs(point.x - previous.x) / 2, Math.abs(point.y - previous.y) / 2);
    const direction = Math.sign(point.x - previous.x);
    return `${path} V ${point.y - radius} Q ${previous.x} ${point.y} ${previous.x + direction * radius} ${point.y} H ${point.x}`;
  }, `M ${visible[0].x} ${visible[0].y}`);
}

function schedulePathUpdate() {
  void nextTick(updateActivePath);
}

onMounted(() => {
  const panel = treeContainer.value?.querySelector('.app-nav-panel');
  if (panel) {
    observer = new MutationObserver(schedulePathUpdate);
    observer.observe(panel, { childList: true, subtree: true, attributes: true });
    resizeObserver = new ResizeObserver(schedulePathUpdate);
    resizeObserver.observe(panel);
  }
  schedulePathUpdate();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  resizeObserver?.disconnect();
});
watch([navigation.trail, isRailMode, drawerWidth, () => customizer.surfaceStyle, () => customizer.direction], schedulePathUpdate, {
  flush: 'post'
});
</script>

<template>
  <v-navigation-drawer
    :location="customizer.direction === 'rtl' ? 'right' : 'left'"
    :model-value="customizer.Sidebar_drawer"
    @update:model-value="customizer.SET_SIDEBAR_DRAWER"
    elevation="0"
    :rail-width="sidebarRailWidth(customizer.surfaceStyle, viewportWidth)"
    mobile-breakpoint="lg"
    app
    :width="drawerWidth"
    :temporary="isMobileDrawer"
    :scrim="isMobileDrawer"
    :rail="isRailMode"
    :style="{ '--drawer-width': drawerWidth + 'px' }"
    :class="['rightSidebar', { 'sidebar-closed': !customizer.Sidebar_drawer }]"
  >
    <div class="sidebar-logo pa-5"><LogoDark /></div>
    <PerfectScrollbar class="sidebar-menu-scroll">
      <div ref="treeContainer" class="sidebar-tree">
        <AppNavPanel
          :index="navigation.index.value"
          :active-id="navigation.activeEntry.value?.id ?? null"
          :rail="isRailMode"
          @navigate="closeMobileDrawer"
          @expand="customizer.SET_MINI_SIDEBAR(false)"
          @depth-change="navDepth = $event"
        />
        <svg v-if="activePath" class="sidebar-active-path" aria-hidden="true">
          <path :d="activePath" />
          <circle
            v-for="(point, index) in pathPoints"
            :key="index"
            :cx="point.x"
            :cy="point.y"
            :r="index === pathPoints.length - 1 ? 3 : 2"
          />
        </svg>
      </div>
    </PerfectScrollbar>
    <div v-if="customizer.Sidebar_drawer" class="sidebar-footer pa-4 text-center">
      <v-chip size="small">1.0.0</v-chip>
    </div>
  </v-navigation-drawer>
</template>
<style src="@/layouts/full/vertical-sidebar/VerticalSidebar.css"></style>
