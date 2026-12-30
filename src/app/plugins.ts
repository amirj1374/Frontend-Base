import { defineAsyncComponent, type App, type Plugin } from 'vue';
import type { Pinia } from 'pinia';
import { installTableClient } from './tableClient';
import VCan from '@/directives/v-can';
import vuetify from '@/plugins/vuetify';
import { router } from '@/router';
import { watchRouteAccess } from '@/router/watchRouteAccess';
import { PerfectScrollbarPlugin } from 'vue3-perfect-scrollbar';
import print from 'vue3-print-nb';
import { UiKitPlugin } from '@amirjalili1374/ui-kit/runtime';
import { UI_VISIBILITY_POLICY } from '@/access/policy';
import { useAccessStore } from '@/stores/access';
import { installGlobalErrorHandlers } from '@/errors/globalHandlers';

/**
 * Keep the browser chart engine lazy. Loading the global `<apexchart>` wrapper on
 * demand keeps ApexCharts out of the startup bundle for pages without charts.
 */
const AsyncApexChart = defineAsyncComponent(() => import('@/components/common/BaseApexChart.vue'));

export function registerStatePlugin(app: App, pinia: Pinia): void {
  // Pinia is a Vue plugin at runtime. The cast keeps local `npm link` builds
  // type-safe when the linked UI Kit resolves Vue's plugin type separately.
  app.use(pinia as unknown as Plugin);
}

export function registerApplicationPlugins(app: App): void {
  // A single app-level UI Kit context is required so the Customizer and every
  // UI Kit component observe the same reactive locale and direction.
  // UI Kit stays generic: it receives a plain evaluator and never sees the
  // application's permission source, tokens or policy objects.
  app.use(UiKitPlugin, {
    locale: 'fa-IR',
    direction: 'rtl',
    permissions: {
      evaluator: (permission: string) => useAccessStore().evaluate(permission, UI_VISIBILITY_POLICY),
      missingEvaluator: 'deny'
    }
  });
  installTableClient(app);
  app.use(router);
  app.onUnmount(watchRouteAccess(router));
  // Runtime (post-startup) errors: Vue, unhandled rejections, router/stale chunks.
  installGlobalErrorHandlers(app, { router });
  app.use(PerfectScrollbarPlugin);
  app.use(print);
  app.use(vuetify);
  app.component('BaseApexChart', AsyncApexChart);
  // eslint-disable-next-line vue/multi-word-component-names -- Keep the legacy public tag for downstream dashboard templates.
  app.component('apexchart', AsyncApexChart);
  app.component(
    'Vue3PersianDatetimePicker',
    defineAsyncComponent(() => import('vue3-persian-datetime-picker'))
  );
  // `v-digit-limit` is registered by UiKitPlugin (identical implementation);
  // registering it again here only produced a duplicate-directive warning.
  app.directive('can', VCan);
}
