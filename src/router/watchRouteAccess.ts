import { watch } from 'vue';
import type { Router } from 'vue-router';
import { ROUTE_ACCESS_POLICY } from '@/access/policy';
import { useAccessStore } from '@/stores/access';
import { resolveRouteRequirement } from './guard';
import { ROUTE_NAMES } from './names';

// Re-evaluate the active route only after the new permission snapshot settles.
export function watchRouteAccess(router: Router) {
  const access = useAccessStore();
  return watch([() => access.generation, () => access.status, router.currentRoute], () => {
    const route = router.currentRoute.value;
    if ((access.status !== 'ready' && access.status !== 'error') || !route.matched.length || route.path.startsWith('/error')) return;
    const requirement = resolveRouteRequirement(route);
    if (requirement && !access.evaluate(requirement, ROUTE_ACCESS_POLICY)) void router.replace({ name: ROUTE_NAMES.forbidden });
  });
}
