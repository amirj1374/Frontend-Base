import { describe, expect, it, vi } from 'vitest';
import type { RouteLocationNormalized } from 'vue-router';
import { createInfrastructureGuard, resolveRouteRequirement, type RouterGuardDependencies } from './guard';
import { ROUTE_NAMES } from './names';

type Meta = { requiresAuth?: boolean; permission?: string | string[] };

const route = (path: string, ...matchedMeta: Meta[]) =>
  ({
    path,
    fullPath: path,
    matched: (matchedMeta.length ? matchedMeta : [{ requiresAuth: true }]).map((meta) => ({ meta }))
  }) as unknown as RouteLocationNormalized;

const dependencies = (overrides: Partial<RouterGuardDependencies> = {}): RouterGuardDependencies => ({
  isAuthenticated: () => true,
  requestLogin: vi.fn(),
  ensureAccessLoaded: vi.fn(),
  canAccessProtectedRoute: () => true,
  ...overrides
});

describe('infrastructure route guard', () => {
  it('hands unauthenticated protected navigation to the identity provider and stops it', async () => {
    const deps = dependencies({ isAuthenticated: () => false });
    const result = await createInfrastructureGuard(deps)(route('/facilities?tab=1'), route('/'), vi.fn());
    expect(deps.requestLogin).toHaveBeenCalledWith('/facilities?tab=1');
    expect(result).toBe(false);
  });

  it('waits for access loading before evaluating protected route permissions', async () => {
    const order: string[] = [];
    const guard = createInfrastructureGuard(
      dependencies({
        ensureAccessLoaded: async () => {
          order.push('load');
        },
        canAccessProtectedRoute: () => {
          order.push('evaluate');
          return true;
        }
      })
    );
    expect(await guard(route('/facilities'), route('/'), vi.fn())).toBe(true);
    expect(order).toEqual(['load', 'evaluate']);
  });

  it('separates access denial and initialization failure from not-found routing', async () => {
    const denied = createInfrastructureGuard(dependencies({ canAccessProtectedRoute: () => false }));
    expect(await denied(route('/facilities'), route('/'), vi.fn())).toEqual({ name: ROUTE_NAMES.forbidden });

    const failed = createInfrastructureGuard(
      dependencies({
        ensureAccessLoaded: () => {
          throw new Error('failed');
        }
      })
    );
    expect(await failed(route('/facilities'), route('/'), vi.fn())).toEqual({ name: ROUTE_NAMES.forbidden });
  });

  it('allows error routes without authentication or access initialization', async () => {
    const deps = dependencies({ isAuthenticated: () => false });
    expect(await createInfrastructureGuard(deps)(route('/error/403'), route('/'), vi.fn())).toBe(true);
    expect(deps.ensureAccessLoaded).not.toHaveBeenCalled();
    expect(deps.requestLogin).not.toHaveBeenCalled();
  });

  it('has no mode-specific bypass: protection is decided only by authentication and access', async () => {
    const deps = dependencies({ canAccessProtectedRoute: () => false });
    expect(await createInfrastructureGuard(deps)(route('/facilities'), route('/'), vi.fn())).toEqual({ name: ROUTE_NAMES.forbidden });
  });

  it('passes the resolved requirement to the access check', async () => {
    const canAccessProtectedRoute = vi.fn(() => true);
    await createInfrastructureGuard(dependencies({ canAccessProtectedRoute }))(
      route('/somewhere', { requiresAuth: true }, { permission: 'perm:explicit' }),
      route('/'),
      vi.fn()
    );
    expect(canAccessProtectedRoute).toHaveBeenCalledWith('perm:explicit');
  });
});

describe('resolveRouteRequirement', () => {
  it('prefers a non-empty meta.permission on the deepest matched record', () => {
    expect(resolveRouteRequirement(route('/x', { permission: 'perm:parent' }, { permission: 'perm:child' }))).toBe('perm:child');
    expect(resolveRouteRequirement(route('/x', { permission: 'perm:parent' }, { permission: '' }))).toBe('perm:parent');
  });

  it('falls back to the page-access map, including nested paths (regression: nested routes were public)', () => {
    const facilities = resolveRouteRequirement(route('/facilities', { requiresAuth: true, permission: '' }));
    expect(facilities).toBeDefined();
    expect(resolveRouteRequirement(route('/facilities/123', { requiresAuth: true }))).toEqual(facilities);
  });

  it('returns undefined for paths without a requirement', () => {
    expect(resolveRouteRequirement(route('/', { requiresAuth: true, permission: '' }))).toBeUndefined();
  });
});
