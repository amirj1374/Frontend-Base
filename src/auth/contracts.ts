import type { App } from 'vue';

/**
 * Supported authentication modes.
 *
 * - `keycloak`: production. Keycloak owns login, session lifecycle and token refresh.
 * - `demo`: development only. No login, no token, no Authorization header.
 *   Rejected at runtime in production builds (see config/runtime.ts).
 */
export type AuthenticationMode = 'keycloak' | 'demo';

/** Decoded access-token claims. Shape is owned by the identity provider. */
export type TokenClaims = Readonly<Record<string, unknown>>;

/** Why an authenticated session ended. */
export type SessionEndReason = 'logout' | 'expired' | 'refresh-failed';

/** Session lifecycle notifications used to keep Pinia state in sync with the identity provider. */
export interface AuthenticationEvents {
  /** The session started or its token was renewed (claims may have changed). */
  onSessionChanged?(claims: TokenClaims | null): void;
  /** The session ended; local session state must be cleared. */
  onSessionEnded?(reason: SessionEndReason): void;
}

export interface TokenRefreshOptions {
  /** Always contact the identity provider, even if the local token still looks valid (use after a server 401). */
  force?: boolean;
  /** Refresh only when the token expires within this many seconds. Ignored when `force` is true. */
  minValiditySeconds?: number;
}

/**
 * Application authentication boundary. Domain code depends on this contract only;
 * it never talks to Keycloak or to token storage directly.
 *
 * Authentication answers *who* the user is. Authorization (what the user may do)
 * lives in src/access and is deliberately independent of this contract.
 */
export interface AuthenticationService {
  readonly mode: AuthenticationMode;
  /** True when API requests must carry `Authorization: Bearer <token>`. */
  readonly usesBearerToken: boolean;
  initialize(app: App, events?: AuthenticationEvents): Promise<void>;
  /** Current in-memory access token, or null. Never read from persistent storage. */
  getAccessToken(): string | null;
  /** Resolves the renewed token, or null when the session cannot be renewed. Never rejects. */
  refreshAccessToken(options?: TokenRefreshOptions): Promise<string | null>;
  isAuthenticated(): boolean;
  getTokenClaims(): TokenClaims | null;
  /** Starts an interactive login. `redirectUri` defaults to the current location. */
  login(redirectUri?: string): Promise<void>;
  /** Ends the session at the identity provider. */
  logout(): Promise<void>;
  /**
   * Handles an unrecoverable session (expired or refresh failed) exactly once:
   * notifies listeners, then starts a new login. Concurrent calls share one run.
   */
  endSession(reason: Exclude<SessionEndReason, 'logout'>): Promise<void>;
}

/**
 * The subset of the keycloak-js instance this application relies on. The
 * `@dsb-norge/vue-keycloak-js` wrapper passes the raw keycloak-js instance as the
 * first `onReady` argument; these members exist directly on that instance.
 */
export interface KeycloakInstance {
  token?: string;
  tokenParsed?: Record<string, unknown>;
  authenticated?: boolean;
  /** keycloak-js: resolves true when refreshed, false when still valid; rejects when the session cannot be renewed. `-1` forces a refresh. */
  updateToken(minValidity?: number): Promise<boolean>;
  login(options?: { redirectUri?: string }): Promise<void>;
  logout(options?: { redirectUri?: string }): Promise<void>;
}
