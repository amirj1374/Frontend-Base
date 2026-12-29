import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from 'vue';

// Keep this a unit test of session initialization: the full plugin/UI graph
// (charts, lottie, UI Kit bundle) is irrelevant here and needs a real browser.
vi.mock('@/config/runtime', () => ({ default: { authMode: 'keycloak' } }));
vi.mock('@/App.vue', () => ({ default: {} }));
vi.mock('./plugins', () => ({ registerApplicationPlugins: vi.fn(), registerStatePlugin: vi.fn() }));
import { createPinia, setActivePinia } from 'pinia';
import type { AuthenticationEvents, AuthenticationService } from '@/auth/contracts';
import { setAuthenticationServiceForTesting } from '@/auth/service';
import { useAccessStore } from '@/stores/access';
import { useAuthStore } from '@/stores/auth';
import { initializeSession, purgeLegacyAuthStorage } from './bootstrap';

// Synthetic identity only.
function fakeAuth(order: string[]) {
  let events: AuthenticationEvents = {};
  const auth: AuthenticationService = {
    mode: 'keycloak',
    usesBearerToken: true,
    initialize: vi.fn(async (_app, subscribed) => {
      order.push('authenticate');
      events = subscribed ?? {};
      events.onSessionChanged?.({ name: 'Synthetic User' });
    }),
    getAccessToken: () => 'synthetic-token',
    refreshAccessToken: async () => 'synthetic-token',
    isAuthenticated: () => true,
    getTokenClaims: () => ({ name: 'Synthetic User' }),
    login: async () => undefined,
    logout: async () => undefined,
    endSession: async () => undefined
  };
  return {
    auth,
    renew: (roles: string[]) => {
      const claims = { resource_access: { VOSOOL: { roles } } };
      auth.getTokenClaims = () => claims;
      events.onSessionChanged?.(claims);
    },
    emitEnded: () => events.onSessionEnded?.('expired')
  };
}

describe('purgeLegacyAuthStorage', () => {
  it('removes tokens and claims persisted by earlier versions and nothing else', () => {
    localStorage.setItem('authToken', 'stale');
    localStorage.setItem('user', '{"token":"stale"}');
    localStorage.setItem('claims', '{}');
    localStorage.setItem('unrelated', 'kept');
    purgeLegacyAuthStorage();
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('claims')).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('kept');
    localStorage.clear();
  });
});

describe('initializeSession', () => {
  beforeEach(() => setActivePinia(createPinia()));
  afterEach(() => setAuthenticationServiceForTesting(null));

  it('authenticates first, then mirrors the session and loads authorization', async () => {
    const order: string[] = [];
    const { auth } = fakeAuth(order);
    setAuthenticationServiceForTesting(auth);
    const access = useAccessStore();
    const load = vi.spyOn(access, 'ensureLoaded');

    await initializeSession(createApp({}));

    expect(order).toEqual(['authenticate']);
    expect(auth.initialize).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(1);
    expect(useAuthStore().displayName).toBe('Synthetic User');
    expect(access.status).toBe('ready');
  });

  it('clears Pinia session state when the identity provider ends the session', async () => {
    const { auth, emitEnded } = fakeAuth([]);
    setAuthenticationServiceForTesting(auth);
    await initializeSession(createApp({}));

    emitEnded();

    expect(useAuthStore().isAuthenticated).toBe(false);
    expect(useAccessStore().status).toBe('idle');
  });

  it('reloads only changed effective permissions, drops late renewals and pending results after logout', async () => {
    const { auth, renew, emitEnded } = fakeAuth([]);
    setAuthenticationServiceForTesting(auth);
    await initializeSession(createApp({}));
    const access = useAccessStore();
    const load = vi.spyOn(access, 'load');
    renew(['a', 'b']);
    renew(['b', 'a', 'a']);
    await access.ensureLoaded();
    expect(load).toHaveBeenCalledTimes(1);
    expect(access.permissions).toEqual(['a', 'b']);
    renew(['b']);
    expect(access.canAccessApi('a')).toBe(false);
    await access.ensureLoaded();
    expect(access.permissions).toEqual(['b']);
    renew(['c']);
    emitEnded();
    renew(['d']);
    await Promise.resolve();
    expect(access.status).toBe('idle');
    expect(access.permissions).toEqual([]);
    expect(useAuthStore().isAuthenticated).toBe(false);
  });
  it('propagates authentication failure so the fatal-error screen is shown', async () => {
    const { auth } = fakeAuth([]);
    auth.initialize = vi.fn(async () => {
      throw new Error('identity provider unreachable');
    });
    setAuthenticationServiceForTesting(auth);
    await expect(initializeSession(createApp({}))).rejects.toThrow('identity provider unreachable');
  });
});
