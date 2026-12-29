import { ROUTE_NAMES } from './names';
import { messages } from '@/messages';

const MainRoutes = {
  path: '/main',
  meta: {
    requiresAuth: true
  },
  redirect: { name: ROUTE_NAMES.dashboard },
  component: () => import('@/layouts/full/FullLayout.vue'),
  children: [
    {
      path: '/lending/products',
      name: 'LendingProducts',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.lending.manage },
      component: () => import('@/views/lending/FacilityManagement.vue')
    },
    {
      path: '/lending/facility-basic-info',
      name: 'LendingFacilityBasicInfo',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.lending.basic },
      component: () => import('@/views/lending/FacilityBasicInfo.vue')
    },
    {
      path: '/collateral/basic-information',
      name: 'CollateralBasicInformation',
      meta: { requiresAuth: true, pageBreadcrumb: true },
      component: () => import('@/views/collateral/BasicInformation.vue')
    },
    {
      path: '/',
      name: ROUTE_NAMES.dashboard,
      meta: { requiresAuth: true, permission: '' },
      component: () => import('@/views/dashboards/default/Dashboard.vue')
    },
    {
      path: '/components',
      name: ROUTE_NAMES.componentShowcase,
      meta: { requiresAuth: true, permission: '', title: messages.showcase.title },
      component: () => import('@/views/ComponentShowcase.vue')
    },
    // DEVELOPMENT ONLY: navigation stress fixture target (src/navigation/devNavigationFixture.ts) and the
    // Adaptive Form showcase.
    // Compiled out of production builds.
    ...(import.meta.env.DEV
      ? [
          {
            path: '/dev/navigation/:segments(.*)*',
            name: 'DevNavigationFixture',
            meta: { requiresAuth: true, permission: '' },
            component: () => import('@/views/dev/NavigationFixturePage.vue')
          },
          {
            // Adaptive Form showcase (AppForm/FormSection); layout follows Customizer › چیدمان فرم‌ها.
            path: '/dev/adaptive-form',
            name: 'DevAdaptiveFormShowcase',
            meta: { requiresAuth: true, permission: '' },
            component: () => import('@/views/dev/AdaptiveFormShowcase.vue')
          }
        ]
      : [])
  ]
};

export default MainRoutes;
