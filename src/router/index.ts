import { ROUTE_ACCESS_POLICY } from '@/access/policy';
import { getAuthenticationService } from '@/auth/service';
import { useAccessStore } from '@/stores/access';
import { createRouter, createWebHistory } from 'vue-router';
import MainRoutes from './MainRoutes';
import { createInfrastructureGuard } from './guard';
import { ROUTE_NAMES, ROUTE_PATHS } from './names';

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: ROUTE_PATHS.forbidden,
      name: ROUTE_NAMES.forbidden,
      component: () => import('@/views/pages/maintenance/error/Error403Page.vue')
    },
    {
      path: ROUTE_PATHS.legacyMainFacilities,
      redirect: { name: ROUTE_NAMES.dashboard }
    },
    {
      path: ROUTE_PATHS.legacyApproval,
      redirect: { name: ROUTE_NAMES.dashboard }
    },
    {
      path: '/:pathMatch(.*)*',
      name: ROUTE_NAMES.notFound,
      component: () => import('@/views/pages/maintenance/error/Error404Page.vue')
    },
    MainRoutes
  ]
});

router.beforeEach(
  createInfrastructureGuard({
    // Single source of truth: the authentication service, not a Pinia copy.
    isAuthenticated: () => getAuthenticationService().isAuthenticated(),
    requestLogin: (targetFullPath) =>
      getAuthenticationService().login(new URL(router.resolve(targetFullPath).href, window.location.origin).href),
    ensureAccessLoaded: () => useAccessStore().ensureLoaded(),
    canAccessProtectedRoute: (requirement) => useAccessStore().evaluate(requirement, ROUTE_ACCESS_POLICY)
  })
);
