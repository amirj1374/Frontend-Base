import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { App } from 'vue';
import type { KeycloakInstance } from './contracts';
import type { KeycloakLifecycleCallbacks } from '@/plugins/key-clock';
import {
  createAuthenticationService,
  DemoAuthenticationService,
  KeycloakAuthenticationService,
  type KeycloakServiceDependencies
} from './service';

/**
 * A fake shaped exactly like the raw keycloak-js instance that
 * vue-keycloak-js passes to `onReady` (no `.keycloak` wrapper property).
 * Synthetic token values only.
 */
function fakeKeycloak(overrides: Partial<KeycloakInstance> = {}): KeycloakInstance {
  return {
    token: 'kc-token-1',
    tokenParsed: { sub: 'synthetic-user', name: 'Synthetic User' },
    authenticated: true,
    updateToken: vi.fn(async () => false),
    login: vi.fn(async () => undefined),
    logout: vi.fn(async () => undefined),
    ...overrides
  };
}

function keycloakService(instance: KeycloakInstance | null, setup?: KeycloakServiceDependencies['setup']) {
  const dependencies: KeycloakServiceDependencies = {
    resolveInstance: () => instance,
    setup: setup ?? (async () => instance as KeycloakInstance),
    logoutRedirectUri: () => 'https://app.example.test/',
    currentLocation: () => 'https://app.example.test/current'
  };
  return new KeycloakAuthenticationService(dependencies);
}

describe('KeycloakAuthenticationService', () => {
  beforeEach(() => localStorage.clear());

  it('reads the token from the keycloak instance and never from persistent storage', () => {
    localStorage.setItem('authToken', 'stale-jwt');
    expect(keycloakService(fakeKeycloak()).getAccessToken()).toBe('kc-token-1');
    expect(keycloakService(fakeKeycloak({ token: undefined })).getAccessToken()).toBeNull();
    expect(keycloakService(null).getAccessToken()).toBeNull();
  });

  it('forces a refresh through the real keycloak-js API (regression: refresh was unreachable)', async () => {
    const instance = fakeKeycloak();
    instance.updateToken = vi.fn(async () => {
      instance.token = 'kc-token-2';
      return true;
    });
    await expect(keycloakService(instance).refreshAccessToken({ force: true })).resolves.toBe('kc-token-2');
    expect(instance.updateToken).toHaveBeenCalledWith(-1);
  });

  it('treats "token still valid" (false) as success, not failure', async () => {
    const instance = fakeKeycloak({ updateToken: vi.fn(async () => false) });
    await expect(keycloakService(instance).refreshAccessToken({ minValiditySeconds: 10 })).resolves.toBe('kc-token-1');
    expect(instance.updateToken).toHaveBeenCalledWith(10);
  });

  it('resolves null (never rejects) when the session cannot be renewed', async () => {
    const instance = fakeKeycloak({
      updateToken: vi.fn(async () => {
        throw new Error('session expired');
      })
    });
    await expect(keycloakService(instance).refreshAccessToken({ force: true })).resolves.toBeNull();
    await expect(keycloakService(null).refreshAccessToken()).resolves.toBeNull();
  });

  it('requires both the authenticated flag and a token', () => {
    expect(keycloakService(fakeKeycloak()).isAuthenticated()).toBe(true);
    expect(keycloakService(fakeKeycloak({ authenticated: false })).isAuthenticated()).toBe(false);
    expect(keycloakService(fakeKeycloak({ token: undefined })).isAuthenticated()).toBe(false);
    expect(keycloakService(null).isAuthenticated()).toBe(false);
  });

  it('publishes session changes on initialize and on renewed tokens', async () => {
    const instance = fakeKeycloak({ updateToken: vi.fn(async () => true) });
    const onSessionChanged = vi.fn();
    const service = keycloakService(instance);
    await service.initialize({} as App, { onSessionChanged });
    expect(onSessionChanged).toHaveBeenCalledWith(instance.tokenParsed);
    await service.refreshAccessToken();
    expect(onSessionChanged).toHaveBeenCalledTimes(2);
  });

  it('ends an unrecoverable session exactly once for concurrent callers', async () => {
    const instance = fakeKeycloak();
    const onSessionEnded = vi.fn();
    const service = keycloakService(instance);
    await service.initialize({} as App, { onSessionEnded });
    await Promise.all([service.endSession('refresh-failed'), service.endSession('expired')]);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledWith('refresh-failed');
    expect(instance.login).toHaveBeenCalledTimes(1);
    expect(instance.login).toHaveBeenCalledWith({ redirectUri: 'https://app.example.test/current' });
  });

  it('reacts to background refresh failure and to keycloak clearing the session', async () => {
    let callbacks: KeycloakLifecycleCallbacks = {};
    const instance = fakeKeycloak();
    const onSessionEnded = vi.fn();
    const service = keycloakService(instance, async (_app, lifecycle) => {
      callbacks = lifecycle ?? {};
      return instance;
    });
    await service.initialize({} as App, { onSessionEnded });

    callbacks.onRefreshFailed?.(instance);
    await vi.waitFor(() => expect(instance.login).toHaveBeenCalledTimes(1));
    expect(onSessionEnded).toHaveBeenLastCalledWith('refresh-failed');
    // A call during an in-progress episode joins it (no second login)…
    await service.endSession('expired');
    expect(instance.login).toHaveBeenCalledTimes(1);

    // …while a later, separate episode is handled on its own.
    callbacks.onLoggedOut?.(instance);
    await vi.waitFor(() => expect(instance.login).toHaveBeenCalledTimes(2));
    expect(onSessionEnded).toHaveBeenLastCalledWith('expired');
  });

  it('logs out at the identity provider and suppresses re-login while logging out', async () => {
    let callbacks: KeycloakLifecycleCallbacks = {};
    const instance = fakeKeycloak();
    const onSessionEnded = vi.fn();
    const service = keycloakService(instance, async (_app, lifecycle) => {
      callbacks = lifecycle ?? {};
      return instance;
    });
    await service.initialize({} as App, { onSessionEnded });

    await service.logout();
    callbacks.onLoggedOut?.(instance);
    await service.endSession('expired');

    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledWith('logout');
    expect(instance.logout).toHaveBeenCalledWith({ redirectUri: 'https://app.example.test/' });
    expect(instance.login).not.toHaveBeenCalled();
  });
});

describe('DemoAuthenticationService', () => {
  it('never produces, reads, or sends a token', async () => {
    localStorage.setItem('authToken', 'stale-jwt');
    const service = new DemoAuthenticationService();
    expect(service.usesBearerToken).toBe(false);
    expect(service.getAccessToken()).toBeNull();
    await expect(service.refreshAccessToken()).resolves.toBeNull();
    expect(service.isAuthenticated()).toBe(true);
    localStorage.clear();
  });

  it('exposes a synthetic identity for the UI only', async () => {
    const onSessionChanged = vi.fn();
    await new DemoAuthenticationService().initialize({} as App, { onSessionChanged });
    expect(onSessionChanged).toHaveBeenCalledWith(expect.objectContaining({ name: 'Demo User' }));
  });
});

describe('createAuthenticationService', () => {
  it('creates exactly the two supported modes', () => {
    expect(createAuthenticationService('keycloak')).toBeInstanceOf(KeycloakAuthenticationService);
    expect(createAuthenticationService('demo')).toBeInstanceOf(DemoAuthenticationService);
  });
});
