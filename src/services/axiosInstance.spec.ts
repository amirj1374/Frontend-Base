import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticationService, KeycloakInstance } from '@/auth/contracts';
import { DemoAuthenticationService, KeycloakAuthenticationService } from '@/auth/service';
import { createHttpClient } from './axiosInstance';

// Synthetic tokens only.
const ok = (config: InternalAxiosRequestConfig, data: unknown = {}): AxiosResponse => ({
  config,
  status: 200,
  statusText: 'OK',
  headers: {},
  data
});

const unauthorized = (config: InternalAxiosRequestConfig) =>
  Promise.reject(
    new AxiosError('unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
      config,
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      data: {}
    })
  );

const bearer = (config: InternalAxiosRequestConfig) => config.headers.get('Authorization');

/** Mutable fake authentication service; `token` is what getAccessToken returns. */
function fakeAuth(overrides: Partial<AuthenticationService> & { token?: string | null } = {}) {
  const state = { token: overrides.token === undefined ? 'token-1' : overrides.token };
  const auth: AuthenticationService = {
    mode: 'keycloak',
    usesBearerToken: true,
    initialize: vi.fn(async () => undefined),
    getAccessToken: () => state.token,
    refreshAccessToken: vi.fn(async () => {
      state.token = 'token-2';
      return state.token;
    }),
    isAuthenticated: () => true,
    getTokenClaims: () => null,
    login: vi.fn(async () => undefined),
    logout: vi.fn(async () => undefined),
    endSession: vi.fn(async () => undefined),
    ...overrides
  };
  return { auth, state };
}

describe('HTTP client authentication', () => {
  it('sends the in-memory token and ignores any stored JWT', async () => {
    localStorage.setItem('authToken', 'stale-jwt');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ok(config));
    const { auth } = fakeAuth();
    const client = createHttpClient({ getAuth: () => auth });
    client.defaults.adapter = adapter as AxiosAdapter;
    await client.get('/resource');
    expect(bearer(adapter.mock.calls[0][0])).toBe('Bearer token-1');
    localStorage.clear();
  });

  it('never sends an Authorization header in demo mode', async () => {
    localStorage.setItem('authToken', 'stale-jwt');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ok(config));
    const client = createHttpClient({ getAuth: () => new DemoAuthenticationService() });
    client.defaults.adapter = adapter as AxiosAdapter;
    await client.get('/public', { headers: { Authorization: 'Bearer injected' } });
    expect(bearer(adapter.mock.calls[0][0])).toBeUndefined();
    localStorage.clear();
  });

  it('coordinates one forced refresh for concurrent 401s and retries each request once', async () => {
    let releaseRefresh!: () => void;
    const { auth, state } = fakeAuth({
      refreshAccessToken: vi.fn(
        () =>
          new Promise<string>((resolve) => {
            releaseRefresh = () => {
              state.token = 'token-2';
              resolve('token-2');
            };
          })
      )
    });
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      bearer(config) === 'Bearer token-2' ? ok(config) : unauthorized(config)
    );
    const client = createHttpClient({ getAuth: () => auth });
    client.defaults.adapter = adapter as AxiosAdapter;

    const requests = Promise.all([client.get('/one'), client.get('/two'), client.get('/three')]);
    await vi.waitFor(() => expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1));
    releaseRefresh();
    await expect(requests).resolves.toHaveLength(3);
    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(auth.refreshAccessToken).toHaveBeenCalledWith({ force: true });
    expect(adapter).toHaveBeenCalledTimes(6);
  });

  it('retries a late 401 with the already-renewed token without refreshing again', async () => {
    const { auth, state } = fakeAuth();
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (bearer(config) === 'Bearer token-1') {
        state.token = 'token-2'; // renewed by another request while this one was in flight
        return unauthorized(config);
      }
      return ok(config);
    });
    const client = createHttpClient({ getAuth: () => auth });
    client.defaults.adapter = adapter as AxiosAdapter;

    await expect(client.get('/late')).resolves.toMatchObject({ status: 200 });
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
    expect(bearer(adapter.mock.calls[1][0])).toBe('Bearer token-2');
  });

  it('never retries a request more than once', async () => {
    const failure = vi.fn();
    const { auth } = fakeAuth();
    const adapter = vi.fn(unauthorized) as unknown as AxiosAdapter;
    const client = createHttpClient({ getAuth: () => auth, onAuthenticationFailure: failure });
    client.defaults.adapter = adapter;
    await expect(client.get('/still-unauthorized')).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(failure).not.toHaveBeenCalled();
  });

  it('ends the session once and rejects every queued request with the original error when refresh fails', async () => {
    const failure = vi.fn();
    const { auth } = fakeAuth({ refreshAccessToken: vi.fn(async () => null) });
    const client = createHttpClient({ getAuth: () => auth, onAuthenticationFailure: failure });
    client.defaults.adapter = vi.fn(unauthorized) as unknown as AxiosAdapter;

    const results = await Promise.allSettled([client.get('/one'), client.get('/two')]);
    expect(results.every((result) => result.status === 'rejected' && result.reason instanceof AxiosError)).toBe(true);
    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(failure).toHaveBeenCalledTimes(1);
  });

  it('does not attempt refresh or session handling for 401s in demo mode', async () => {
    const failure = vi.fn();
    const demo = new DemoAuthenticationService();
    const refresh = vi.spyOn(demo, 'refreshAccessToken');
    const client = createHttpClient({ getAuth: () => demo, onAuthenticationFailure: failure });
    client.defaults.adapter = vi.fn(unauthorized) as unknown as AxiosAdapter;
    await expect(client.get('/protected')).rejects.toMatchObject({ response: { status: 401 } });
    expect(refresh).not.toHaveBeenCalled();
    expect(failure).not.toHaveBeenCalled();
  });

  it('passes non-401 errors through untouched', async () => {
    const { auth } = fakeAuth();
    const client = createHttpClient({ getAuth: () => auth });
    client.defaults.adapter = (async (config: InternalAxiosRequestConfig) =>
      Promise.reject(
        new AxiosError('forbidden', 'ERR_BAD_REQUEST', config, undefined, {
          config,
          status: 403,
          statusText: 'Forbidden',
          headers: {},
          data: {}
        })
      )) as AxiosAdapter;
    await expect(client.get('/forbidden')).rejects.toMatchObject({ response: { status: 403 } });
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });

  it('recovers from a 401 end-to-end with a real-shaped keycloak instance', async () => {
    const instance: KeycloakInstance = {
      token: 'kc-token-1',
      authenticated: true,
      updateToken: vi.fn(async (minValidity?: number) => {
        if (minValidity !== -1) return false;
        instance.token = 'kc-token-2';
        return true;
      }),
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined)
    };
    const service = new KeycloakAuthenticationService({
      resolveInstance: () => instance,
      setup: async () => instance,
      logoutRedirectUri: () => 'https://app.example.test/',
      currentLocation: () => 'https://app.example.test/'
    });
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      bearer(config) === 'Bearer kc-token-2' ? ok(config) : unauthorized(config)
    );
    const client = createHttpClient({ getAuth: () => service });
    client.defaults.adapter = adapter as AxiosAdapter;

    await expect(client.get('/protected')).resolves.toMatchObject({ status: 200 });
    expect(instance.updateToken).toHaveBeenCalledWith(-1);
    expect(instance.login).not.toHaveBeenCalled();
  });
});

describe('per-request replay policy', () => {
  it.each([
    ['get', 'safe', 2],
    ['head', 'safe', 2],
    ['post', 'safe', 1],
    ['delete', 'never', 1],
    ['get', 'never', 1],
    ['post', 'idempotent', 2],
    ['post', undefined, 2]
  ] as const)('handles %s with %s', async (method, authRetryPolicy, expected) => {
    const { auth } = fakeAuth();
    const client = createHttpClient({ getAuth: () => auth });
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      bearer(config) === 'Bearer token-1' ? unauthorized(config) : ok(config)
    );
    const response = client.request({ method, url: '/test', headers: { 'Idempotency-Key': 'test-key' }, authRetryPolicy, adapter });
    if (expected === 2) await expect(response).resolves.toMatchObject({ status: 200 });
    else await expect(response).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(expected);
    for (const [request] of adapter.mock.calls) expect(request.headers.get('Idempotency-Key')).toBe('test-key');
  });
  it('does not resume cancelled reads and still recovers a sibling request', async () => {
    const { auth, state } = fakeAuth();
    let finish!: () => void;
    auth.refreshAccessToken = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          finish = () => {
            state.token = 'token-2';
            resolve(state.token);
          };
        })
    );
    const client = createHttpClient({ getAuth: () => auth });
    const controller = new AbortController();
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      bearer(config) === 'Bearer token-1' ? unauthorized(config) : ok(config)
    );
    const result = Promise.allSettled([
      client.get('/first', { adapter, signal: controller.signal }),
      client.get('/second', { adapter }),
      client.post('/third', {}, { adapter, authRetryPolicy: 'safe' })
    ]);
    await vi.waitFor(() => expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1));
    controller.abort();
    finish();
    expect(await result).toMatchObject([
      { status: 'rejected', reason: { code: 'ERR_CANCELED' } },
      { status: 'fulfilled' },
      { status: 'rejected', reason: { response: { status: 401 } } }
    ]);
    expect(adapter).toHaveBeenCalledTimes(4);
  });
  it('does not replay after logout', async () => {
    const { auth } = fakeAuth({ isAuthenticated: () => false });
    const client = createHttpClient({ getAuth: () => auth });
    const adapter = vi.fn(unauthorized);
    await expect(client.get('/test', { adapter })).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(1);
  });
});
