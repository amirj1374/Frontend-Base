import type { NavigationGuard, RouteLocationNormalized } from 'vue-router';
import type { AccessRequirement } from '@/access/policy';
import { requiredPermissionFor } from '@/config/pageAccess';
import { ROUTE_NAMES } from './names';

/**
 * The same guard runs in every mode. Demo mode passes it through the demo
 * authentication service (always authenticated) and demo permission source,
 * so route protection is exercised exactly as in production.
 */
export interface RouterGuardDependencies {
  isAuthenticated: () => boolean;
  /** Starts an interactive login that returns to `targetFullPath`. */
  requestLogin: (targetFullPath: string) => void | Promise<void>;
  ensureAccessLoaded: () => void | Promise<void>;
  canAccessProtectedRoute: (requirement: AccessRequirement) => boolean;
}

const isInfrastructureRoute = (to: RouteLocationNormalized) => to.path.startsWith('/error');

/**
 * Requirement for a route: an explicit non-empty `meta.permission` on the
 * deepest matched record wins; otherwise the page-access map is consulted.
 */
export function resolveRouteRequirement(to: RouteLocationNormalized): AccessRequirement {
  for (let index = to.matched.length - 1; index >= 0; index--) {
    const permission = to.matched[index].meta?.permission as AccessRequirement;
    const hasPermission = Array.isArray(permission) ? permission.length > 0 : Boolean(permission);
    if (hasPermission) return permission;
  }
  return requiredPermissionFor(to.path);
}

export function createInfrastructureGuard(dependencies: RouterGuardDependencies): NavigationGuard {
  return async (to) => {
    if (isInfrastructureRoute(to)) return true;

    if (to.matched.some((record) => record.meta.requiresAuth) && !dependencies.isAuthenticated()) {
      // The identity provider owns login; navigation stops until it returns.
      await dependencies.requestLogin(to.fullPath);
      return false;
    }

    try {
      await dependencies.ensureAccessLoaded();
    } catch {
      return { name: ROUTE_NAMES.forbidden };
    }

    return dependencies.canAccessProtectedRoute(resolveRouteRequirement(to)) ? true : { name: ROUTE_NAMES.forbidden };
  };
}
