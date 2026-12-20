import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { ROUTE_ACCESS_POLICY } from '@/access/policy';
import { createAsyncPermissionSource, createStaticPermissionSource, type PermissionSourceContext } from '@/access/permissionSource';
import { DEMO_GRANT_ALL_SOURCE, createDemoPermissionSource } from '@/access/sources';
import { useAccessStore } from './access';

describe('useAccessStore demo authorization (development only)', () => {
  beforeEach(() => setActivePinia(createPinia()));
  const noContext: PermissionSourceContext = { getAccessToken: () => null, getTokenClaims: () => null };

  it('grant-all demo source allows every protected route and element', async () => {
    const s = useAccessStore();
    s.configure(DEMO_GRANT_ALL_SOURCE, noContext);
    await s.ensureLoaded();
    expect(s.grantAll).toBe(true);
    expect(s.evaluate('perm:anything', ROUTE_ACCESS_POLICY)).toBe(true);
    expect(s.canAccessApi('perm:anything')).toBe(true);
  });

  it('a synthetic demo list exercises denied states', async () => {
    const s = useAccessStore();
    s.configure(createDemoPermissionSource('demo:allowed'), noContext);
    await s.ensureLoaded();
    expect(s.grantAll).toBe(false);
    expect(s.evaluate('demo:allowed', ROUTE_ACCESS_POLICY)).toBe(true);
    expect(s.evaluate('demo:other', ROUTE_ACCESS_POLICY)).toBe(false);
  });

  it('grant-all is never derived from a source that does not declare it, and is cleared on reset', async () => {
    const s = useAccessStore();
    s.configure(createStaticPermissionSource('normal', ['*']), noContext);
    await s.ensureLoaded();
    expect(s.grantAll).toBe(false);
    expect(s.evaluate('perm:x', ROUTE_ACCESS_POLICY)).toBe(false);
    s.configure(DEMO_GRANT_ALL_SOURCE, noContext);
    await s.ensureLoaded();
    s.clear();
    expect(s.grantAll).toBe(false);
  });
});

// Synthetic permissions only — these are infrastructure fixtures, not production contracts.
const context: PermissionSourceContext = { getAccessToken: () => null, getTokenClaims: () => null };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('useAccessStore', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('moves idle → loading → ready and exposes the permissions', async () => {
    const pending = deferred<string[]>();
    const s = useAccessStore();
    s.configure(
      createAsyncPermissionSource('synthetic', () => pending.promise),
      context
    );
    expect(s.status).toBe('idle');
    const loading = s.ensureLoaded();
    expect(s.status).toBe('loading');
    pending.resolve(['perm:alpha', 'perm:beta']);
    await loading;
    expect(s.status).toBe('ready');
    expect(s.loaded).toBe(true);
    expect(s.permissions).toEqual(['perm:alpha', 'perm:beta']);
    expect(s.sourceId).toBe('synthetic');
  });

  it('grants only listed permissions once ready', async () => {
    const s = useAccessStore();
    s.configure(createStaticPermissionSource('synthetic', ['perm:alpha']), context);
    await s.ensureLoaded();
    expect(s.canAccessApi('perm:alpha')).toBe(true);
    expect(s.canAccessApi('perm:gamma')).toBe(false);
    expect(s.evaluate('perm:alpha', ROUTE_ACCESS_POLICY)).toBe(true);
    expect(s.evaluate('perm:gamma', ROUTE_ACCESS_POLICY)).toBe(false);
  });

  it('treats public (undefined/null) requirements as accessible', () => {
    const s = useAccessStore();
    expect(s.canAccessApi(undefined)).toBe(true);
    expect(s.canAccessApi(null)).toBe(true);
  });

  it('denies protected UI and routes alike while unresolved or empty (A6)', async () => {
    const s = useAccessStore();
    expect(s.canAccessApi('perm:anything')).toBe(false);
    expect(s.evaluate('perm:anything', ROUTE_ACCESS_POLICY)).toBe(false);

    s.configure(createStaticPermissionSource('synthetic', []), context);
    await s.ensureLoaded();
    expect(s.canAccessApi('perm:anything')).toBe(false);
    expect(s.evaluate('perm:anything', ROUTE_ACCESS_POLICY)).toBe(false);
    expect(s.canAccessApi(undefined)).toBe(true); // elements without a requirement stay visible
  });

  it('records a failing source as error and denies everything protected', async () => {
    const s = useAccessStore();
    s.configure(
      createAsyncPermissionSource('failing', async () => {
        throw new Error('upstream down');
      }),
      context
    );
    await expect(s.ensureLoaded()).resolves.toBeUndefined();
    expect(s.status).toBe('error');
    expect(s.error?.message).toBe('upstream down');
    expect(s.canAccessApi('perm:alpha')).toBe(false);
    expect(s.canAccessAny(['perm:alpha'])).toBe(false);
    expect(s.evaluate('perm:alpha', ROUTE_ACCESS_POLICY)).toBe(false);
  });

  it('reports a missing source configuration as an error instead of granting access', async () => {
    const s = useAccessStore();
    await s.load();
    expect(s.status).toBe('error');
    expect(s.error?.kind).toBe('configuration');
    expect(s.canAccessApi('perm:alpha')).toBe(false);
  });

  it('joins an in-flight load instead of reading the source twice', async () => {
    const load = vi.fn(async () => ['perm:alpha']);
    const s = useAccessStore();
    s.configure({ id: 'counting', load }, context);
    await Promise.all([s.ensureLoaded(), s.ensureLoaded(), s.ensureLoaded()]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('never lets a stale response overwrite a cleared session', async () => {
    const pending = deferred<string[]>();
    const s = useAccessStore();
    s.configure(
      createAsyncPermissionSource('slow', () => pending.promise),
      context
    );
    const loading = s.ensureLoaded();
    s.clear();
    pending.resolve(['perm:previous-session']);
    await loading;
    expect(s.status).toBe('idle');
    expect(s.permissions).toEqual([]);
  });

  it('canAccessAny passes when at least one permission is granted', async () => {
    const s = useAccessStore();
    s.configure(createStaticPermissionSource('synthetic', ['perm:alpha']), context);
    await s.ensureLoaded();
    expect(s.canAccessAny(['perm:alpha', 'perm:beta'])).toBe(true);
    expect(s.canAccessAny(['perm:gamma', 'perm:delta'])).toBe(false);
    expect(s.canAccessAny([])).toBe(true);
  });

  it('clear() resets the snapshot but keeps the source configured', async () => {
    const s = useAccessStore();
    s.configure(createStaticPermissionSource('synthetic', ['perm:alpha']), context);
    await s.ensureLoaded();
    s.clear();
    expect(s.status).toBe('idle');
    expect(s.permissions).toEqual([]);
    await s.ensureLoaded();
    expect(s.permissions).toEqual(['perm:alpha']);
  });
});
