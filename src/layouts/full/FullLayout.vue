<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { useDisplay } from 'vuetify';
import { AppNavBreadcrumbs } from '@amirjalili1374/ui-kit/layout';
import { SHELL_FRAME_GAP } from '@/navigation/sidebarWidth';
import { provideAppNavigation } from '@/navigation/useAppNavigation';
import { messages } from '@/messages';
import { dismissErrorToast, errorToast } from '@/errors/errorToast';
import VerticalSidebarVue from './vertical-sidebar/VerticalSidebar.vue';
import VerticalHeaderVue from './vertical-header/VerticalHeader.vue';
import Customizer from './customizer/CustomizerPanel.vue';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';

const customizer = useCustomizerStore();
const route = useRoute();
const display = useDisplay();
watch(
  () => route.path,
  () => {
    const main = document.querySelector<HTMLElement>('.v-main');
    if (main) main.scrollTop = 0;
  },
  { flush: 'post' }
);
// One navigation context for sidebar, header search and breadcrumbs.
const navigation = provideAppNavigation();
// Deep routes below a menu entry (e.g. a detail page) may name themselves via route.meta.title.
const deepTitle = computed(() =>
  navigation.activeEntry.value && route.path !== navigation.activeEntry.value.to && typeof route.meta.title === 'string'
    ? route.meta.title
    : undefined
);
const showBreadcrumbs = computed(() => !route.meta.pageBreadcrumb && (navigation.trail.value.length > 1 || !!deepTitle.value));

watch(
  [() => navigation.activeEntry.value?.title, deepTitle, () => route.meta.title],
  ([title, detailTitle, routeTitle]) => {
    document.title = detailTitle || title || (typeof routeTitle === 'string' ? routeTitle : messages.navigation.appTitle);
  },
  { immediate: true }
);
onBeforeUnmount(() => {
  document.title = messages.navigation.appTitle;
});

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
      :style="{ '--frame-gap': SHELL_FRAME_GAP + 'px' }"
      :class="[
        customizer.fontTheme,
        `surface-${customizer.surfaceStyle}`,
        customizer.mini_sidebar ? 'mini-sidebar' : '',
        customizer.inputBg ? 'inputWithbg' : '',
        customizer.compactHeader || String(customizer.surfaceStyle) === 'precision' ? 'compact-header' : ''
      ]"
    >
      <Customizer />
      <v-snackbar
        :key="errorToast.sequence.value"
        :model-value="errorToast.visible.value"
        :color="errorToast.kind.value"
        :timeout="5000"
        @update:model-value="!$event && dismissErrorToast()"
      >
        {{ errorToast.message.value }}
      </v-snackbar>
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
<style lang="scss" src="@/layouts/full/FullLayout.scss"></style>
