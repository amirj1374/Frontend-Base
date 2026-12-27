# Testing and verification

## Commands

| Check | Command | CI job |
|---|---|---|
| Install (reproducible) | `bun install --frozen-lockfile` | all jobs |
| Lint | `bun run lint:check` | `lint` |
| Format | `bun run format:check` | `lint` job |
| Typecheck (app + Vite config) | `bun run typecheck` | yes |
| Unit/component tests | `bun run test` | `test:run` |
| Coverage | `bun run test:coverage` | yes |
| Release build + artifact check | `bun run build:prelive && bun run verify:release prelive` (same for `live`) | yes |
| Everything above (prelive) | `bun run validate` | — |
| Against the local UI Kit | `bun run uikit:verify` (see UI_KIT_LOCAL_LINK.md) | — |

Tests live next to the code (`src/**/*.spec.ts`, Vitest + happy-dom). Key suites:

| Subsystem | Tests |
|---|---|
| Config / env | `src/config/runtime.spec.ts`, `src/config/diagnostics.spec.ts` |
| Bootstrap / startup | `src/app/bootstrap.spec.ts`, `src/app/start.spec.ts` |
| Auth | `src/auth/service.spec.ts`, `src/stores/auth.spec.ts` |
| Authorization | `src/access/*.spec.ts`, `src/stores/access.spec.ts`, `src/router/guard.spec.ts`, `src/composables/useAccess.spec.ts` |
| HTTP | `src/services/axiosInstance.spec.ts` |
| Errors | `src/errors/*.spec.ts`, `src/views/pages/maintenance/error/Error401Page.spec.ts` |
| Forms / validation | `src/forms/*.spec.ts` |
| Navigation and drawer width | `src/navigation/*.spec.ts` |
| Loading | `src/loading/blockingLoader.spec.ts`, `src/components/loading/AppBlockingLoader.spec.ts` |
| Persian-only guard | `src/quality/persianOnly.spec.ts`, `src/messages.spec.ts` |

Components that import the UI Kit package entry need `vi.mock('@amirjalili1374/ui-kit', …)` in unit
tests (the package entry imports CSS that Node cannot load); see `Error401Page.spec.ts`.

## Integration with a new UI Kit build (without publishing)

1. Quick loop: the local link (`UI_KIT_LOCAL_LINK.md`) + `bun run uikit:verify` + browser check.
2. Exact published artifact: in UI-kit `bun run build:lib && npm pack`; copy Frontend-Base (without
   `node_modules`, `dist`, `.git`) to a temporary folder, `bun install --frozen-lockfile`, extract the
   tarball into that copy's `node_modules/@amirjalili1374/ui-kit` (a same-version `bun add <tgz>` is
   served from Bun's cache), then run typecheck, tests, `build:prelive`, `verify:release prelive`.
   Never do this in the real checkout.

## Browser verification (manual checklist)

Use an isolated browser profile (e.g. a fresh Chrome profile or Playwright with a temporary context).
Start `bun run dev` (Demo auth, no Keycloak). Check:

1. `/`: dashboard renders, layout is RTL, all text Persian, header shows the Demo User, no Keycloak
   requests. Expected console noise: `[DEV] Frontend permission bypass is active` (if enabled) and
   refused calls to `VITE_API_BASE_URL` when no development backend runs.
2. `/components`: DataTable shows rows and `1–N / N رکورد`; create dialog — amount `1234567` shows
   `1,234,567`, typed `0` shows `0`; saving adds a row; edit dialog shows an existing `0`.
3. "نمایش لودینگ" shows the blocking overlay (`role=status`, `aria-live=polite`) and hides it;
   repeat with reduced motion enabled.
4. Palette button → Customizer: switch every font in the "فونت" tab; text must change and no font
   request may fail (DevTools → Network).
5. `/error/403` and an unknown path show the 403/404 pages.
6. Invalid configuration: `VITE_API_BASE_URL=x bun run dev` → Persian configuration page naming
   `VITE_API_BASE_URL` and `.env.dev`, without the value and without a retry button.
7. Keycloak (`bun run dev:prelive` or `dev:demo`): the browser is redirected to the Keycloak login
   page; full login requires real credentials.
8. Navigation with the local UI Kit: open a deep `/dev/navigation/*` entry from the sidebar and
   check the active path and drawer width. Switch to «منوی بالایی» in the Customizer's «سبک» tab,
   apply the change and check nested menus with the keyboard. Below the desktop breakpoint, check the
   temporary drawer. Search with Ctrl/Cmd+K using Persian and Latin keyboard layouts, then pin and
   revisit a result and check breadcrumbs.
9. Adaptive Form with the local UI Kit: open `/dev/adaptive-form`, enter sample values and trigger a
   required-field error. Apply each of the four form layouts and verify values and errors are retained.
   In step mode, verify an invalid section prevents advancing. Check dependent province/city fields,
   successful demo submission and reset.
