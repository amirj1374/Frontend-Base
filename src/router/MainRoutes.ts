import { ROUTE_NAMES } from './names';

const MainRoutes = {
  path: '/main',
  meta: {
    requiresAuth: true
  },
  redirect: { name: ROUTE_NAMES.dashboard },
  component: () => import('@/layouts/full/FullLayout.vue'),
  children: [
    {
      path: '/',
      name: ROUTE_NAMES.dashboard,
      meta: { requiresAuth: true, permission: '' },
      component: () => import('@/views/dashboards/default/Dashboard.vue')
    },
    {
      path: '/components',
      name: ROUTE_NAMES.componentShowcase,
      meta: { requiresAuth: true, permission: '' },
      component: () => import('@/views/ComponentShowcase.vue')
    },
    // DEVELOPMENT ONLY: target of the navigation stress fixture (src/navigation/devNavigationFixture.ts).
    // Compiled out of production builds.
    ...(import.meta.env.DEV
      ? [
          {
            path: '/dev/navigation/:segments(.*)*',
            name: 'DevNavigationFixture',
            meta: { requiresAuth: true, permission: '' },
            component: () => import('@/views/dev/NavigationFixturePage.vue')
          }
        ]
      : [])
  ]
};

export default MainRoutes;
