import type { AuthenticationMode } from '@/auth/contracts';
import { createClaimPermissionSource, createStaticPermissionSource, type PermissionSource } from './permissionSource';

/*
 * ============================================================================
 * INTEGRATION POINT — application permission source
 * ============================================================================
 * The final Keycloak role/permission contract (claim names, role mappings,
 * backend authorization requirements) has NOT been defined yet.
 *
 * Until it is, the Keycloak mode uses the mapping that existed before this
 * infrastructure — the `resource_access.VOSOOL.roles` claim — so no current
 * access decision changes. It is PROVISIONAL and is not a production contract.
 *
 * To connect the real contract, replace PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE:
 *   - token-derived:   createClaimPermissionSource('id', (claims) => <path to list>)
 *   - backend-derived: createAsyncPermissionSource('id', async (ctx) => (await http.get(...)).data)
 * Nothing else in the application needs to change.
 * ============================================================================
 */

interface ProvisionalVosoolClaims {
  resource_access?: { VOSOOL?: { roles?: unknown } };
}

/** PROVISIONAL: preserves the pre-existing `resource_access.VOSOOL.roles` mapping. */
export const PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE: PermissionSource = createClaimPermissionSource(
  'provisional:resource_access.VOSOOL.roles',
  (claims) => (claims as ProvisionalVosoolClaims).resource_access?.VOSOOL?.roles
);

/**
 * DEVELOPMENT/QA ONLY — demo authorization.
 *
 * Default (`VITE_DEMO_PERMISSIONS` unset or `*`): every UI permission is granted
 * so all pages, menus and actions can be inspected. Set a comma-separated list of
 * SYNTHETIC permissions to exercise denied/hidden states, e.g. `demo:a,demo:b`.
 * These values are never production roles and are never sent to any backend.
 */
export const DEMO_GRANT_ALL_SOURCE: PermissionSource = Object.freeze({
  id: 'demo:all',
  grantsAll: true,
  load: async () => []
});

export function createDemoPermissionSource(spec: string | undefined): PermissionSource {
  const normalized = spec?.trim();
  if (!normalized || normalized === '*') return DEMO_GRANT_ALL_SOURCE;
  return createStaticPermissionSource(
    'demo:list',
    normalized.split(',').map((permission) => permission.trim())
  );
}

export function createApplicationPermissionSource(mode: AuthenticationMode, demoPermissions?: string): PermissionSource {
  // `import.meta.env.PROD` is a build-time constant: demo sources never reach production bundles.
  return !import.meta.env.PROD && mode === 'demo' ? createDemoPermissionSource(demoPermissions) : PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE;
}
