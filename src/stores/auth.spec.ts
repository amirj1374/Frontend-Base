import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const { logout, clearReferenceCache } = vi.hoisted(() => ({
  logout: vi.fn(async () => undefined),
  clearReferenceCache: vi.fn()
}));
vi.mock('@/auth/service', () => ({ getAuthenticationService: () => ({ logout }) }));
vi.mock('@/services/referenceCache', () => ({ clearReferenceCache }));

import { createStaticPermissionSource } from '@/access/permissionSource';
import { useAccessStore } from './access';
import { useAuthStore } from './auth';

describe('auth store', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('mirrors session claims in memory only', () => {
    const store = useAuthStore();
    store.setSession({ sub: 'synthetic', name: 'Synthetic User', branchCode: '000' });
    expect(store.isAuthenticated).toBe(true);
    expect(store.displayName).toBe('Synthetic User');
    expect(store.branchCode).toBe('000');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('clears identity, the access snapshot and session caches when the session ends', async () => {
    const access = useAccessStore();
    access.configure(createStaticPermissionSource('synthetic', ['perm:previous-session']), {
      getAccessToken: () => null,
      getTokenClaims: () => null
    });
    await access.ensureLoaded();
    const store = useAuthStore();
    store.setSession({ name: 'Synthetic User' });

    store.clearSession();

    expect(store.isAuthenticated).toBe(false);
    expect(store.claims).toBeNull();
    expect(access.status).toBe('idle');
    expect(access.permissions).toEqual([]);
    expect(clearReferenceCache).toHaveBeenCalledTimes(1);
  });

  it('logout clears local state and ends the identity-provider session', () => {
    const store = useAuthStore();
    store.setSession({ name: 'Synthetic User' });
    store.logout();
    expect(store.isAuthenticated).toBe(false);
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
