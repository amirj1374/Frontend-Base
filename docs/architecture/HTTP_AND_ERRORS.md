# HTTP and Application Errors

The application provides its Axios singleton through UiKitPlugin.tableClientKey at startup. It owns base URL, timeouts, authentication, token refresh and error handling. Use a relative API resource and responseMapper for server rows. Supply an explicit axiosInstance only for an isolated fixture or a distinct transport. In component tests register installTableClient. Never mutate the library singleton.

Parallel fetch or Axios wrappers are compatibility or domain-specific paths until migrated. New infrastructure code must use the canonical transport. Domain endpoint strings and response contracts remain unchanged.

Infrastructure errors normalize to configuration, initialization, network, timeout, unauthenticated, forbidden, not-found, validation, conflict, server, and unknown categories. A backend error may provide a stable `code` and a user-safe Persian `message`; the backend must never put technical or sensitive details in that message. A raw cause is retained only for controlled debugging.

Concurrent `401` responses share one token refresh. After recovery the interceptor replays an eligible request at most once. Omitted policy retains the previous behavior including mutations. It rejects other transport failures without retrying.

## Reference data

`src/services/referenceCache.ts` exposes `cachedGet` for static lookup lists. The key is Axios's resolved URL with query parameters. Concurrent callers share the pending promise, entries expire after five minutes by default, and rejected requests are removed. A session reset can clear the cache through `clearReferenceCache`. Callers should treat the shared response as read-only and use ordinary requests for user-specific or changing data.

## Implemented error handling (current code)

**Normalization** — `src/errors/appError.ts` `normalizeAppError(error, fallbackKind)` → `AppError { kind, status, code, transportCode, message, details, cause, retryable }`. `code` is the backend's stable string code; `transportCode` holds Axios codes such as `ECONNABORTED`. HTTP status remains numeric. A malformed or absent backend message falls back to a generic Persian message; messages are rendered as text and limited to 500 characters. Validation payloads remain in `details`. `RuntimeConfigurationError` becomes kind `configuration` (never retryable) with a Persian message from `src/config/diagnostics.ts`.

**Toast and conditions** — in the main layout, call `showErrorToast` explicitly in a `catch`. It displays the normalized message and returns the normalized error for branching. Calls outside the main layout can use `normalizeHttpError` without a toast. The shared client still rejects the original Axios error; it never shows toasts automatically, avoiding duplicate notifications and intermediate 401s during refresh.

```ts
import { showErrorToast } from '@/errors/errorToast';

try {
  await axiosInstance.get('/api/example');
} catch (error) {
  const result = showErrorToast(error);
  if (result.status === 401) {
    // Handle a final 401 if needed; the shared client already attempted recovery.
  } else if (result.code === 'EXAMPLE_CONFLICT') {
    // Handle this backend business error.
  }
}
```

The toast shows the last requested message in the authenticated main layout. Forms and DataTable have their own inline error UI; opt in per caller to avoid duplicate messages. A successful 401 retry never reaches `catch`.

**Success and application messages** — `showResponseToast(response)` explicitly reads a valid top-level `message` from a successful Axios response and returns whether it displayed a message. Missing, invalid or non-2xx messages are ignored; the response and its data are unchanged. Existing endpoints may continue returning arrays or other response shapes. For frontend-owned Persian messages, use `showToast(messages.someSection.success, 'success')`; supported types are `success`, `error`, `info` and `warning` (default `info`). The toast host is in the main layout and each new message restarts its display timer.

```ts
import { showResponseToast, showToast } from '@/errors/errorToast';

const response = await axiosInstance.post('/api/example', payload);
if (!showResponseToast(response)) showToast(messages.common.saveSuccess, 'success');
```

The optional successful response contract is `{ "message": "عملیات انجام شد.", "data": { ... } }`.
Only `message` is used by the toast helper; `data` is an example, not a required envelope. List responses for
the data table retain their existing contract, including `content` and `page` for pagination. The backend must
only provide user-safe messages; frontend renders them as text and rejects control characters and messages over 500 characters.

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
- The default console reporter omits HTTP error messages from production summaries. The original `cause` (an AxiosError carries the `Authorization` header) is logged only in development.
- A failing reporter never breaks the handler. No external observability sink is configured; plug one in by passing another `reporter`.

Tests: `src/errors/*.spec.ts`, `src/app/start.spec.ts`, `src/views/pages/maintenance/error/Error401Page.spec.ts`.

## Replay and cancellation

Axios request option `authRetryPolicy` controls replay after successful token recovery. The original 401 is rejected when replay is disallowed. A denied replay can still join the shared token refresh.

| Value | Eligible requests |
|---|---|
| omitted | Legacy behavior for all methods |
| never | None |
| safe | GET, HEAD, OPTIONS |
| idempotent | Explicit opt-in for an operation whose backend contract permits repetition |

Use `client.post(url, body, { authRetryPolicy: 'never' })` to prevent automatic replay. For a service with confirmed idempotency support, provide the same caller-owned Idempotency-Key for the logical operation. No key is generated here and no existing endpoint was migrated. The policy does not retry transport errors or guarantee deduplication at the server.

Forward the Axios signal through every GET adapter. Aborted reads are not replayed after token recovery. Axios cancellation and AbortError normalize to cancelled, with retryable false and no error toast or global report. Never infer that a mutation was rolled back from an aborted client request.

## Table transport

App bootstrap calls installTableClient before mounting. Keep endpoint paths relative to the configured API. App-injected routing refuses absolute or protocol-relative API and export URLs. Links supplied by row data do not inherit this app client. A deliberate axiosInstance override takes precedence and is responsible for its own routing. The old package still uses explicit bindings. Only pass trusted service paths to authenticated clients. The Showcase fixture uses a separate in-memory adapter.

### Local demo dashboard reads

The dev-only middleware in build/dashboardDev.ts accepts same-origin loopback GETs to call-report-request and consignment-info with a known dashboard period. It forwards no browser credentials, refuses redirects and does not expose upstream error bodies. A missing upstream remains HTTP 404. Timeout, invalid JSON and connection failures return 502. The chart shows a Persian error instead of raw transport text. See [environment setup](../development/ENVIRONMENTS.md) and src/services/dashboardDev.spec.ts. The middleware is separate from application authentication and does not handle any writes.

### Table read errors

AtlasTable uses the application-provided readResponseMessage to validate response.data.message. A rejected or missing message falls back to localized UI Kit text. UI Kit 1.14.0 preserves previous rows and selection, shows a single alert with retry inside the body, and suppresses the empty state while the alert is present. A failed refresh after a successful save retains its separate success warning.
