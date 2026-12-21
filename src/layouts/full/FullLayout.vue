<script setup lang="ts">
import { computed, nextTick, onMounted, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { useDisplay } from 'vuetify';
import { AppNavBreadcrumbs } from '@amirjalili1374/ui-kit';
import { provideAppNavigation } from '@/navigation/useAppNavigation';
import VerticalSidebarVue from './vertical-sidebar/VerticalSidebar.vue';
import VerticalHeaderVue from './vertical-header/VerticalHeader.vue';
import Customizer from './customizer/CustomizerPanel.vue';
import { useCustomizerStore } from '@amirjalili1374/ui-kit';

const customizer = useCustomizerStore();
const route = useRoute();
const display = useDisplay();
// One navigation context for sidebar, header search and breadcrumbs.
const navigation = provideAppNavigation();
// Deep routes below a menu entry (e.g. a detail page) may name themselves via route.meta.title.
const deepTitle = computed(() =>
  navigation.activeEntry.value && route.path !== navigation.activeEntry.value.to && typeof route.meta.title === 'string'
    ? route.meta.title
    : undefined
);
const showBreadcrumbs = computed(() => navigation.trail.value.length > 1 || !!deepTitle.value);

async function syncPageScrollbarColor() {
  await nextTick();
  requestAnimationFrame(() => {
    const application = document.querySelector<HTMLElement>('.v-application');
    if (!application) return;

    const primary = getComputedStyle(application).getPropertyValue('--v-theme-primary').trim();
    if (primary) document.documentElement.style.setProperty('--app-theme-primary', primary);
  });
}

onMounted(syncPageScrollbarColor);
watch(() => customizer.actTheme, syncPageScrollbarColor, { flush: 'post' });
</script>

<template>
  <v-locale-provider :rtl="customizer.direction === 'rtl'">
    <v-app
      :theme="customizer.actTheme"
      :class="[
        customizer.fontTheme,
        `surface-${customizer.surfaceStyle}`,
        customizer.mini_sidebar ? 'mini-sidebar' : '',
        customizer.inputBg ? 'inputWithbg' : '',
        customizer.compactHeader ? 'compact-header' : ''
      ]"
    >
      <Customizer />
      <!-- Show sidebar when menu orientation is vertical -->
      <!-- Horizontal orientation keeps the drawer below lg, where the header menubar is hidden. -->
      <VerticalSidebarVue v-if="customizer.menuOrientation === 'vertical' || !display.lgAndUp.value" />
      <VerticalHeaderVue />
      <v-main>
        <v-container fluid class="page-wrapper">
          <div>
            <AppNavBreadcrumbs v-if="showBreadcrumbs" :trail="navigation.trail.value" :current-title="deepTitle" />
            <RouterView />
            <!-- <v-btn
              class="customizer-btn"
              size="small"
              variant="flat"
              color="secondary"
              @click.stop="customizer.SET_CUSTOMIZER_DRAWER(!customizer.Customizer_drawer)"
            >
              <IconSettings/>
            </v-btn> -->
          </div>
        </v-container>
      </v-main>
    </v-app>
  </v-locale-provider>
</template>
<style lang="scss">
// Ensure sidebar and main content are positioned correctly below fixed header
.v-navigation-drawer.rightSidebar {
  /* SAMAP layout: the drawer owns the full right edge; only main content starts below the header. */
  top: 0 !important;
  height: 100vh !important;
}

.v-main {
  /* v-main owns the RTL page scrollbar. Keep its scroll rail below the fixed
     80px header instead of allowing it to run behind the app bar. */
  height: calc(100vh - var(--app-header-height, 80px));
  margin-top: var(--app-header-height, 80px);
  padding-top: 0 !important;
}

.v-application {
  --app-header-height: 80px;
}

.v-application.compact-header {
  --app-header-height: 56px;
}

@media (max-width: 600px) {
  .v-application {
    --app-header-height: 56px;
  }
}

.v-application.compact-header .app-header.topbar,
.v-application.compact-header .app-header.topbar.v-toolbar {
  height: var(--app-header-height) !important;
  min-height: var(--app-header-height) !important;
}

.v-application.compact-header .app-header.topbar {
  padding-block: 0 !important;
}

.v-application.compact-header .app-header.topbar .v-toolbar__content {
  height: var(--app-header-height) !important;
}

.v-application.compact-header .app-header.topbar .profileBtn {
  width: 38px !important;
  height: 38px !important;
  min-width: 38px !important;
}

.v-application.compact-header .app-header.topbar .profileBtn .v-avatar {
  width: 30px !important;
  height: 30px !important;
}
</style>
