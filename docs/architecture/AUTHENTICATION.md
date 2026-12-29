# Authentication

Authentication answers *who* the user is. It is application infrastructure, not a UI Kit concern, and is deliberately separate from authorization (see [PERMISSIONS.md](PERMISSIONS.md)). Backend enforcement remains authoritative.

## Supported modes

`VITE_AUTH_MODE` accepts exactly two values (`src/config/runtime.ts`):

| Mode | Purpose | Login | Token | `Authorization` header |
| --- | --- | --- | --- | --- |
| `keycloak` (default) | Production | Keycloak (`onLoad: login-required`, PKCE S256) | In memory only (keycloak-js instance) | `Bearer <token>` |
| `demo` | Local development only | None | Never created, stored or sent | Never sent (removed if present) |

`demo` is rejected at runtime whenever Vite reports a production build (`PROD`), so a production artifact cannot boot in demo mode. The legacy `jwt`, `initializer` and `dev` modes were removed; configuring them fails fast.

Keycloak URL, realm and public client ID come from typed runtime configuration. No frontend client secret is supported.

## Building blocks

| Concern | Location |
| --- | --- |
| Contract (`AuthenticationService`, session events, Keycloak instance shape) | `src/auth/contracts.ts` |
| Keycloak and demo implementations, singleton accessor | `src/auth/service.ts` |
| Keycloak installation and lifecycle callbacks | `src/plugins/key-clock.ts` |
| HTTP integration (bearer token, 401 recovery) | `src/services/axiosInstance.ts` |
| Session state for the UI (claims, `isAuthenticated`) | `src/stores/auth.ts` |
| Startup order | `src/app/bootstrap.ts` (`initializeSession`) |
| Navigation | `src/router/guard.ts`, `src/router/index.ts` |

`@dsb-norge/vue-keycloak-js` calls `onReady(rawKeycloakInstance, wrapper)`. The application keeps the **raw keycloak-js instance** and uses its documented API (`token`, `tokenParsed`, `updateToken`, `login`, `logout`).

## Lifecycle

1. **Startup** — `initializeSession` purges tokens persisted by earlier versions (`authToken`, `user`, `claims` in localStorage), initializes the auth service (Keycloak redirects to login when there is no session), mirrors claims into the auth store, then loads authorization. Only afterwards are the router and plugins installed, so no protected navigation happens before authentication.
2. **Background refresh** — the Keycloak wrapper renews the token every 10 s when it expires within 60 s. Renewals update the auth store claims. Changed effective permissions refresh the access snapshot. Notifications after session end are ignored until the next bootstrap.
3. **HTTP 401** — the client retries each request at most once:
   - if the token changed since the request was sent, it retries with the current token;
   - otherwise all concurrent 401s share **one** forced refresh (`updateToken(-1)`) and eligible requests retry under the [HTTP replay policy](HTTP_AND_ERRORS.md#replay-and-cancellation);
   - if refresh fails, `endSession('refresh-failed')` runs once: Pinia session state is cleared and Keycloak login starts, returning to the current page. The original `AxiosError` is rejected.
   In demo mode a 401 is passed through unchanged (no refresh, no redirect).
4. **Session expiry** — a failed background refresh or Keycloak clearing the session triggers the same single-flight `endSession`.
5. **Logout** — `useAuthStore().logout()` clears local state and calls Keycloak logout (redirect to the application base URL). Session-expiry handling is suppressed while logging out.
6. **Navigation** — the guard asks the auth service (not a Pinia copy) whether the user is authenticated; if not, it starts Keycloak login for the target URL and cancels the navigation.

`keycloak-js` resolves `updateToken` with `false` when the token is still valid. That is treated as success; only a rejection means the session cannot be renewed.

Each browser tab initializes Keycloak and keeps its own tokens in memory; no token is shared through browser
storage or messaging. A new tab can use the existing Keycloak SSO session, subject to the identity provider's
configuration, and independently loads permissions. The login-status iframe is disabled: logout in another tab
is detected on refresh failure or a rejected request, not guaranteed immediately. Backend authorization remains
authoritative for every request.

## Rules for contributors

- Never read or write tokens in `localStorage`/`sessionStorage`, and never copy tokens into Pinia.
- Use the shared HTTP client (`src/services/axiosInstance.ts`); do not create axios instances or add your own auth interceptors.
- Domain code depends on `getAuthenticationService()`/the auth store, never on Keycloak directly.
- Test with a fake shaped like the raw keycloak-js instance (see `src/auth/service.spec.ts`).
