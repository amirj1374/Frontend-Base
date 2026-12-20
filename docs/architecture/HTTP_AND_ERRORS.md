# HTTP and Application Errors

The consumer Axios singleton is the canonical HTTP transport. It owns API base URL, timeout, authentication headers, coordinated token refresh, and unauthenticated behavior. UI Kit DataTables receive this instance explicitly; UI Kit global Axios configuration is not the application transport.

Parallel fetch or Axios wrappers are compatibility or domain-specific paths until migrated. New infrastructure code must use the canonical transport. Domain endpoint strings and response contracts remain unchanged.

Infrastructure errors normalize to configuration, initialization, network, timeout, unauthenticated, forbidden, not-found, validation, conflict, server, and unknown categories. UI messages do not automatically expose arbitrary server payloads. A raw cause is retained only for controlled debugging.

Concurrent `401` responses must coordinate one refresh, queued requests must settle deterministically, and any request may retry authentication at most once. Unsafe mutations are not automatically retried merely because transport retry support exists.

## Implemented error handling (current code)

**Normalization** — `src/errors/appError.ts` `normalizeAppError(error, fallbackKind)` → `AppError { kind, status, code, message, details, cause, retryable }`. `RuntimeConfigurationError` becomes kind `configuration` (never retryable) with a Persian message from `src/config/diagnostics.ts`.

**Startup (fatal) failures** — `src/main.ts` → `startApplication(() => import('@/app/bootstrap'), mountFatalError)` (`src/app/start.ts`). The bootstrap is imported dynamically so errors thrown while modules evaluate (e.g. invalid configuration) still reach the fatal view instead of a blank page. `mountFatalError` (`src/app/fatalError.ts`) renders `Error401Page.vue` with the error `kind`; content comes from `describeFatalError(kind)` (`src/errors/fatalErrorContent.ts`, texts in `messages.errors.fatal`):

| kind | Content | Retry button |
|---|---|---|
| `configuration` | invalid configuration | no |
| `network`, `timeout` | server unreachable | yes |
| `server` | server error | yes |
| `forbidden` | existing 403 texts | no |
| `not-found`, `validation`, `conflict` | general startup failure | yes |
| `unauthenticated`, `initialization`, `unknown`, none | original authentication texts (unchanged look for Keycloak failures) | yes |

If the page itself cannot load, a minimal Persian DOM fallback is rendered with the same content rules.

**Runtime failures** — `installGlobalErrorHandlers(app, { router })` (`src/errors/globalHandlers.ts`, installed in `src/app/plugins.ts` after the router):

- `app.config.errorHandler`, `unhandledrejection`, and `window` `error` events (resource-load events without an error object are ignored) are normalized and passed to an `ErrorReporter`.
- Router errors: a stale lazy chunk (`Failed to fetch dynamically imported module`, etc.) triggers **one** reload per 60 s (`sessionStorage` key `app:chunk-reload-at`), then is only reported; other router errors are reported.
- The default console reporter logs only `{source, info, kind, status, code, message}` in production. The original `cause` (an AxiosError carries the `Authorization` header) is logged only in development.
- A failing reporter never breaks the handler. No external observability sink is configured; plug one in by passing another `reporter`.

Tests: `src/errors/*.spec.ts`, `src/app/start.spec.ts`, `src/views/pages/maintenance/error/Error401Page.spec.ts`.
