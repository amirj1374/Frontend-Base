import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import { it, expect, vi } from 'vitest';
import { useAccessStore } from '@/stores/access';
import { createStaticPermissionSource } from '@/access/permissionSource';
import { watchRouteAccess } from './watchRouteAccess';
import { ROUTE_NAMES } from './names';
it('checks the active protected route after a settled revocation and detaches cleanly', async () => {
  setActivePinia(createPinia());
  const access = useAccessStore();
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/test', meta: { permission: 'a' }, component: {} },
      { path: '/error/403', name: ROUTE_NAMES.forbidden, component: {} }
    ]
  });
  await router.push('/test');
  const stop = watchRouteAccess(router);
  const configure = async (permissions: string[]) => {
    access.configure(createStaticPermissionSource('test', permissions), { getAccessToken: () => null, getTokenClaims: () => null });
    await access.ensureLoaded();
  };
  await configure(['a']);
  expect(router.currentRoute.value.path).toBe('/test');
  await configure([]);
  await vi.waitFor(() => expect(router.currentRoute.value.name).toBe(ROUTE_NAMES.forbidden));
  stop();
  await router.push('/test');
  await configure([]);
  expect(router.currentRoute.value.path).toBe('/test');
});
