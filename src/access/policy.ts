/**
 * Pure, framework-free access evaluation.
 *
 * This module decides *how* a requirement is checked against a permission
 * snapshot. It deliberately knows nothing about Keycloak, tokens, or business
 * permission codes — those arrive through a PermissionSource (see permissionSource.ts).
 */
export type AccessRequirement = string | readonly string[] | null | undefined;

export type UnresolvedAccessPolicy = 'allow' | 'deny';

/**
 * Lifecycle of the permission snapshot.
 * - `idle`: no permissions requested yet.
 * - `loading`: a permission source is being read.
 * - `ready`: `permissions` is authoritative for this session.
 * - `error`: the source failed; permissions are unknown.
 */
export type AccessStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AccessEvaluationOptions {
  /** `any` (default): one listed permission suffices. `all`: every listed permission is required. */
  mode?: 'any' | 'all';
  /** Decision while status is `idle` or `loading`. Default `deny`: unknown never grants. */
  unresolved?: UnresolvedAccessPolicy;
  /** Decision when the snapshot is ready but contains no permissions. Default `deny`. */
  empty?: UnresolvedAccessPolicy;
  /** Decision when the permission source failed. Default `deny`; failures never grant access. */
  failed?: UnresolvedAccessPolicy;
}

export interface AccessSnapshot {
  status: AccessStatus;
  permissions: readonly string[];
  /** DEVELOPMENT ONLY: demo grant-all (never true in production builds). */
  grantAll?: boolean;
}

/**
 * Protected navigation fails closed in every non-ready state.
 * Used by the route guard.
 */
export const ROUTE_ACCESS_POLICY: Readonly<AccessEvaluationOptions> = Object.freeze({
  unresolved: 'deny',
  empty: 'deny',
  failed: 'deny'
});

/**
 * Visibility of protected menus and UI elements (sidebar, v-can, useAccess, UI Kit
 * evaluator). Approved decision (A6): an element that declares a requirement is
 * hidden/disabled until permissions are known and include it — unknown never
 * grants. Elements without a requirement are always shown. This is UI convenience
 * only; the backend remains the authority for every protected operation.
 */
export const UI_VISIBILITY_POLICY: Readonly<AccessEvaluationOptions> = Object.freeze({
  unresolved: 'deny',
  empty: 'deny',
  failed: 'deny'
});

/** Temporary development-only visual bypass. Authentication and backend calls remain unchanged. */
export function isDevelopmentPermissionBypassActive(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_DEV_PERMISSION_BYPASS === 'true';
}

/** Shared evaluator for routes, menus and actions. Missing requirements are public. */
export function evaluateAccess(snapshot: AccessSnapshot, requirement: AccessRequirement, options: AccessEvaluationOptions = {}): boolean {
  if (isDevelopmentPermissionBypassActive()) return true;
  const requirements = Array.isArray(requirement) ? requirement.filter(Boolean) : requirement ? [requirement] : [];

  if (requirements.length === 0) return true;
  if (snapshot.grantAll && snapshot.status === 'ready' && !import.meta.env.PROD) return true;
  if (snapshot.status === 'error') return (options.failed ?? 'deny') === 'allow';
  if (snapshot.status !== 'ready') return (options.unresolved ?? 'deny') === 'allow';
  if (snapshot.permissions.length === 0) return (options.empty ?? 'deny') === 'allow';

  const contains = (permission: string) => snapshot.permissions.includes(permission);
  return (options.mode ?? 'any') === 'all' ? requirements.every(contains) : requirements.some(contains);
}
