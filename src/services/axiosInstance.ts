import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import runtimeConfig from '@/config/runtime';
import { getAuthenticationService } from '@/auth/service';
import type { AuthenticationService } from '@/auth/contracts';
import { normalizeAppError } from '@/errors/appError';

export type AuthRetryPolicy = 'never' | 'safe' | 'idempotent';
declare module 'axios' {
  interface AxiosRequestConfig {
    /** Omitted preserves historical one-time replay. idempotent requires a verified endpoint contract. */
    authRetryPolicy?: AuthRetryPolicy;
  }
}
function canReplay(request: InternalAxiosRequestConfig) {
  switch (request.authRetryPolicy) {
    case undefined:
    case 'idempotent':
      return true;
    case 'safe':
      return ['get', 'head', 'options'].includes(request.method?.toLowerCase() ?? 'get');
    default:
      return false;
  }
}
/** Per-request bookkeeping for the 401 recovery flow. */
type AuthenticatedRequest = InternalAxiosRequestConfig & {
  /** The access token this request was sent with (null when sent without one). */
  _authToken?: string | null;
  /** Set once the request has been retried after a 401; prevents retry loops. */
  _retry?: boolean;
};

export interface HttpClientDependencies {
  /** Resolves the active authentication service (resolved per request, never cached at import time). */
  getAuth: () => AuthenticationService;
  /** Runs once per burst of unrecoverable 401s (refresh failed / session gone). */
  onAuthenticationFailure?: () => Promise<void> | void;
}

const defaultDependencies = (): HttpClientDependencies => ({
  getAuth: getAuthenticationService,
  onAuthenticationFailure: () => getAuthenticationService().endSession('refresh-failed')
});

/**
 * Creates the application HTTP client.
 *
 * Authentication behaviour:
 * - Bearer token comes only from the in-memory authentication service; demo mode
 *   sends no Authorization header at all.
 * - On 401, a request is retried at most once:
 *   1. If the token was already renewed after this request was sent, retry with it.
 *   2. Otherwise all concurrent 401s share ONE forced refresh, then retry.
 *   3. If refresh fails, the session-end handler runs once and the error is rejected.
 * - Rejections keep the original AxiosError so existing callers are unaffected;
 *   use `normalizeHttpError` to obtain a typed AppError.
 */
export function createHttpClient(dependencies: HttpClientDependencies = defaultDependencies()): AxiosInstance {
  const instance = axios.create({
    baseURL: runtimeConfig.apiBaseUrl,
    timeout: 30_000,
    headers: { 'Content-Type': 'application/json' }
  });
  let refreshPromise: Promise<string | null> | null = null;
  let authenticationFailurePromise: Promise<void> | null = null;

  const freshToken = (auth: AuthenticationService): Promise<string | null> => {
    refreshPromise ??= auth
      .refreshAccessToken({ force: true })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
    return refreshPromise;
  };

  const handleAuthenticationFailure = (): Promise<void> => {
    authenticationFailurePromise ??= Promise.resolve()
      .then(() => dependencies.onAuthenticationFailure?.())
      .catch(() => undefined)
      .finally(() => {
        authenticationFailurePromise = null;
      });
    return authenticationFailurePromise;
  };

  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const request = config as AuthenticatedRequest;
    const auth = dependencies.getAuth();
    if (!auth.usesBearerToken) {
      request.headers.delete('Authorization');
      request._authToken = null;
      return request;
    }
    const token = auth.getAccessToken();
    request._authToken = token;
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (!axios.isAxiosError(error) || error.response?.status !== 401) return Promise.reject(error);
      const request = error.config as AuthenticatedRequest | undefined;
      const auth = dependencies.getAuth();
      if (!request || request._retry || !auth.usesBearerToken) return Promise.reject(error);

      if (request.signal?.aborted) throw new axios.CanceledError();
      request._retry = true;
      const current = auth.getAccessToken();
      const token = current && current !== request._authToken ? current : await freshToken(auth);

      if (request.signal?.aborted) throw new axios.CanceledError();
      if (token) {
        if (!canReplay(request) || auth !== dependencies.getAuth() || !auth.isAuthenticated()) throw error;
        request._authToken = token;
        request.headers.set('Authorization', `Bearer ${token}`);
        return instance(request);
      }

      await handleAuthenticationFailure();
      return Promise.reject(error);
    }
  );

  return instance;
}

/** Converts any thrown value (including AxiosError) into a typed AppError. */
export const normalizeHttpError = normalizeAppError;

const axiosInstance = createHttpClient();
export default axiosInstance;
