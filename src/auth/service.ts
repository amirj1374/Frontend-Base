import type { App } from 'vue';
import runtimeConfig from '@/config/runtime';
import { getKeycloakInstance, setupKeycloak } from '@/plugins/key-clock';
import type {
  AuthenticationEvents,
  AuthenticationMode,
  AuthenticationService,
  KeycloakInstance,
  SessionEndReason,
  TokenClaims,
  TokenRefreshOptions
} from './contracts';

/** Background refresh threshold used when no explicit minimum validity is requested. */
const DEFAULT_MIN_VALIDITY_SECONDS = 30;

export interface KeycloakServiceDependencies {
  /** Resolves the raw keycloak-js instance (injectable for tests). */
  resolveInstance: () => KeycloakInstance | null;
  /** Installs Keycloak; resolves with the ready instance. */
  setup: typeof setupKeycloak;
  /** Absolute URL Keycloak returns to after logout. */
  logoutRedirectUri: () => string;
  /** Current absolute URL, used as the default post-login destination. */
  currentLocation: () => string;
}

const defaultKeycloakDependencies = (): KeycloakServiceDependencies => ({
  resolveInstance: getKeycloakInstance,
  setup: setupKeycloak,
  logoutRedirectUri: () => new URL(runtimeConfig.appBaseUrl, window.location.origin).href,
  currentLocation: () => window.location.href
});

/**
 * Keycloak-backed authentication. Tokens live only in the keycloak-js instance
 * (memory); nothing is written to localStorage or sessionStorage.
 */
export class KeycloakAuthenticationService implements AuthenticationService {
  readonly mode = 'keycloak' as const;
  readonly usesBearerToken = true;

  private events: AuthenticationEvents = {};
  private sessionEnding: Promise<void> | null = null;
  private loggingOut = false;

  constructor(private readonly dependencies: KeycloakServiceDependencies = defaultKeycloakDependencies()) {}

  async initialize(app: App, events: AuthenticationEvents = {}): Promise<void> {
    this.events = events;
    await this.dependencies.setup(app, {
      onTokenRefreshed: () => {
        if (!this.loggingOut && !this.sessionEnding) this.events.onSessionChanged?.(this.getTokenClaims());
      },
      onRefreshFailed: () => {
        void this.endSession('refresh-failed');
      },
      onLoggedOut: () => {
        if (!this.loggingOut) void this.endSession('expired');
      }
    });
    this.events.onSessionChanged?.(this.getTokenClaims());
  }

  getAccessToken(): string | null {
    return this.dependencies.resolveInstance()?.token ?? null;
  }

  async refreshAccessToken(options: TokenRefreshOptions = {}): Promise<string | null> {
    const instance = this.dependencies.resolveInstance();
    if (!instance) return null;
    // keycloak-js resolves `false` when the token is still valid — that is success,
    // not failure. Only a rejection means the session cannot be renewed.
    const minValidity = options.force ? -1 : (options.minValiditySeconds ?? DEFAULT_MIN_VALIDITY_SECONDS);
    try {
      const refreshed = await instance.updateToken(minValidity);
      if (this.loggingOut || this.sessionEnding) return null;
      if (refreshed) this.events.onSessionChanged?.(this.getTokenClaims());
      return instance.token ?? null;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    const instance = this.dependencies.resolveInstance();
    return !this.loggingOut && !this.sessionEnding && Boolean(instance?.authenticated && instance.token);
  }

  getTokenClaims(): TokenClaims | null {
    return this.dependencies.resolveInstance()?.tokenParsed ?? null;
  }

  async login(redirectUri?: string): Promise<void> {
    const instance = this.dependencies.resolveInstance();
    if (!instance) throw new Error('Keycloak is not initialized');
    await instance.login({ redirectUri: redirectUri ?? this.dependencies.currentLocation() });
  }

  async logout(): Promise<void> {
    this.loggingOut = true;
    this.events.onSessionEnded?.('logout');
    const instance = this.dependencies.resolveInstance();
    if (instance) await instance.logout({ redirectUri: this.dependencies.logoutRedirectUri() });
  }

  endSession(reason: Exclude<SessionEndReason, 'logout'>): Promise<void> {
    if (this.loggingOut) return Promise.resolve();
    this.sessionEnding ??= (async () => {
      this.events.onSessionEnded?.(reason);
      await this.login();
    })().finally(() => {
      this.sessionEnding = null;
    });
    return this.sessionEnding;
  }
}

/**
 * Development-only mode: always "authenticated", never produces, stores or sends
 * a token. Server-side authorization is unaffected (requests are anonymous).
 */
export class DemoAuthenticationService implements AuthenticationService {
  readonly mode = 'demo' as const;
  readonly usesBearerToken = false;

  async initialize(_app: App, events: AuthenticationEvents = {}): Promise<void> {
    events.onSessionChanged?.(this.getTokenClaims());
  }

  getAccessToken(): null {
    return null;
  }

  async refreshAccessToken(): Promise<null> {
    return null;
  }

  isAuthenticated(): boolean {
    return true;
  }

  /**
   * Synthetic, clearly labelled development identity. Not a credential; never sent
   * to any API. Defined inside the class so it is removed with it from production bundles.
   */
  private readonly identity: TokenClaims = Object.freeze({
    sub: 'demo-user',
    name: 'Demo User',
    preferred_username: 'demo'
  });

  getTokenClaims(): TokenClaims {
    return this.identity;
  }

  async login(): Promise<void> {
    // Demo mode has no login.
  }

  async logout(): Promise<void> {
    // Demo mode has no identity-provider session to end.
  }

  async endSession(): Promise<void> {
    // Demo mode has no session that can expire.
  }
}

export function createAuthenticationService(mode: AuthenticationMode): AuthenticationService {
  // `import.meta.env.PROD` is a build-time constant: production bundles never contain
  // a reachable demo service (runtime config also rejects `demo` in production).
  if (!import.meta.env.PROD && mode === 'demo') return new DemoAuthenticationService();
  return new KeycloakAuthenticationService();
}

let authenticationService: AuthenticationService | null = null;

/** The single application authentication service for the configured mode. */
export function getAuthenticationService(): AuthenticationService {
  authenticationService ??= createAuthenticationService(runtimeConfig.authMode);
  return authenticationService;
}

export function setAuthenticationServiceForTesting(service: AuthenticationService | null): void {
  authenticationService = service;
}

export type { AuthenticationMode, AuthenticationService } from './contracts';
