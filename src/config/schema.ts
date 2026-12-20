/**
 * Pure runtime-configuration schema and validation.
 *
 * This module has no dependency on `import.meta.env`, so it is shared by:
 * - the application (src/config/runtime.ts) at startup, and
 * - the build (vite.config.ts), which validates the selected mode as a
 *   production build and refuses to emit an unsafe artifact.
 */

/**
 * `keycloak` is the production mode. `demo` is development-only (no login, no
 * token) and is rejected for production builds.
 */
export const AUTH_MODES = ['keycloak', 'demo'] as const;

export type AuthMode = (typeof AUTH_MODES)[number];

export interface RuntimeEnvironment {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_BASE_URL?: string;
  readonly VITE_AUTH_MODE?: string;
  readonly VITE_KEYCLOAK_URL?: string;
  readonly VITE_KEYCLOAK_REALM?: string;
  readonly VITE_KEYCLOAK_CLIENT_ID?: string;
  readonly VITE_DEBUG?: string;
  readonly VITE_DEV_PERMISSION_BYPASS?: string;
  /** Consumer-owned path used to persist the UI Kit customizer string. */
  readonly VITE_CUSTOMIZER_ENDPOINT?: string;
  readonly VITE_APP_TITLE?: string;
  readonly VITE_APP_ENV?: string;
  readonly DEV?: boolean;
  readonly PROD?: boolean;
  readonly TEST?: boolean;
}

export interface RuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appBaseUrl: string;
  readonly authMode: AuthMode;
  readonly keycloak: Readonly<{
    url: string;
    realm: string;
    clientId: string;
  }>;
  readonly debug: boolean;
  /** Development-only visual permission bypass; never enabled outside dev. */
  readonly devPermissionBypass: boolean;
  /** Consumer-owned API endpoint; UI Kit never contains this value. */
  readonly customizerEndpoint: string;
  readonly appTitle: string;
  readonly appEnv: string;
}

/** Why a configuration key was rejected (used for diagnostics; never carries the value). */
export type ConfigurationIssueReason = 'missing' | 'invalid-url' | 'invalid-value' | 'not-allowed' | 'secret-like';

export interface ConfigurationIssue {
  key: string;
  reason: ConfigurationIssueReason;
}

export class RuntimeConfigurationError extends Error {
  /** The offending variable name, when a single key is responsible. */
  readonly key?: string;
  readonly reason?: ConfigurationIssueReason;

  constructor(message: string, issue?: ConfigurationIssue) {
    super(message);
    this.name = 'RuntimeConfigurationError';
    this.key = issue?.key;
    this.reason = issue?.reason;
  }
}

const read = (value: string | undefined): string | undefined => {
  const normalized = value?.trim();
  return normalized || undefined;
};

const required = (env: RuntimeEnvironment, key: keyof RuntimeEnvironment): string => {
  const value = read(env[key] as string | undefined);
  if (!value) throw new RuntimeConfigurationError(`Missing required runtime configuration: ${key}`, { key, reason: 'missing' });
  return value;
};

const normalizeAbsoluteUrl = (value: string, key: string): string => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('unsupported protocol');
    return url.toString().replace(/\/$/, '');
  } catch {
    throw new RuntimeConfigurationError(`${key} must be an absolute HTTP(S) URL`, { key, reason: 'invalid-url' });
  }
};

const normalizeAppBaseUrl = (value: string | undefined): string => {
  const base = read(value) ?? '/';
  if (/^https?:\/\//i.test(base)) return normalizeAbsoluteUrl(base, 'VITE_BASE_URL');
  return `/${base.replace(/^\/+|\/+$/g, '')}${base === '/' ? '' : '/'}`;
};

const normalizeAuthMode = (value: string | undefined): AuthMode => {
  const mode = (read(value) ?? 'keycloak').toLowerCase();
  if ((AUTH_MODES as readonly string[]).includes(mode)) return mode as AuthMode;
  throw new RuntimeConfigurationError(`VITE_AUTH_MODE must be one of: ${AUTH_MODES.join(', ')}`, {
    key: 'VITE_AUTH_MODE',
    reason: 'invalid-value'
  });
};

export const createRuntimeConfig = (env: RuntimeEnvironment): RuntimeConfig => {
  const authMode = normalizeAuthMode(env.VITE_AUTH_MODE);
  if (env.PROD && authMode === 'demo') {
    throw new RuntimeConfigurationError(`${authMode} authentication is not allowed in production`, {
      key: 'VITE_AUTH_MODE',
      reason: 'not-allowed'
    });
  }

  const keycloakRequired = authMode === 'keycloak';
  const keycloakUrl = keycloakRequired
    ? normalizeAbsoluteUrl(required(env, 'VITE_KEYCLOAK_URL'), 'VITE_KEYCLOAK_URL')
    : read(env.VITE_KEYCLOAK_URL)
      ? normalizeAbsoluteUrl(env.VITE_KEYCLOAK_URL!, 'VITE_KEYCLOAK_URL')
      : '';

  const appEnv = read(env.VITE_APP_ENV) ?? (env.PROD ? 'production' : 'development');
  const devPermissionBypass =
    !env.PROD && ['dev', 'development'].includes(appEnv.toLowerCase()) && read(env.VITE_DEV_PERMISSION_BYPASS)?.toLowerCase() === 'true';
  // Intentional, development-only warning so the bypass is never active unnoticed.
  // eslint-disable-next-line no-console
  if (devPermissionBypass && typeof console !== 'undefined') console.warn('[DEV] Frontend permission bypass is active');
  return Object.freeze({
    apiBaseUrl: normalizeAbsoluteUrl(required(env, 'VITE_API_BASE_URL'), 'VITE_API_BASE_URL'),
    appBaseUrl: normalizeAppBaseUrl(env.VITE_BASE_URL),
    authMode,
    keycloak: Object.freeze({
      url: keycloakUrl,
      realm: keycloakRequired ? required(env, 'VITE_KEYCLOAK_REALM') : (read(env.VITE_KEYCLOAK_REALM) ?? ''),
      clientId: keycloakRequired ? required(env, 'VITE_KEYCLOAK_CLIENT_ID') : (read(env.VITE_KEYCLOAK_CLIENT_ID) ?? '')
    }),
    debug: read(env.VITE_DEBUG)?.toLowerCase() === 'true',
    devPermissionBypass,
    customizerEndpoint: read(env.VITE_CUSTOMIZER_ENDPOINT) ?? 'api/v1/customizer',
    appTitle: read(env.VITE_APP_TITLE) ?? 'Vosool Frontend',
    appEnv
  });
};

/**
 * `VITE_*` variables are compiled into the browser bundle and are public.
 * Names suggesting secrets are rejected so a credential can never ship by mistake.
 */
const SECRET_LIKE_NAME = /(SECRET|PASSWORD|PASSWD|PRIVATE[_-]?KEY|API[_-]?KEY|ACCESS[_-]?KEY|TOKEN|CREDENTIAL)/i;

export function findSecretLikeClientVariables(env: Readonly<Record<string, string | undefined>>): string[] {
  return Object.keys(env)
    .filter((key) => key.startsWith('VITE_') && SECRET_LIKE_NAME.test(key))
    .sort();
}

/**
 * Validates the environment of a release build exactly as the production app
 * would at startup, plus release-only rules. Throws `RuntimeConfigurationError`.
 */
export function validateReleaseEnvironment(env: Readonly<Record<string, string | undefined>>): RuntimeConfig {
  const secretLike = findSecretLikeClientVariables(env);
  if (secretLike.length) {
    throw new RuntimeConfigurationError(
      `Secret-like client variables are not allowed (they would be public in the bundle): ${secretLike.join(', ')}`,
      { key: secretLike[0], reason: 'secret-like' }
    );
  }
  return createRuntimeConfig({ ...env, PROD: true, DEV: false, TEST: false });
}
