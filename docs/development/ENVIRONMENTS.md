# Environments, Builds and Releases

Configuration is selected **at build time** with a Vite mode. Each mode reads `.env`, `.env.<mode>`, then `.env.<mode>.local` (git-ignored, for machine-specific overrides), then process environment variables (CI). All `VITE_*` values are **public** — they are compiled into the browser bundle. Never put secrets in them; the build rejects secret-like names (`*SECRET*`, `*PASSWORD*`, `*TOKEN*`, `*API_KEY*`, …).

## Modes in this repository

| Mode | File | Auth | Purpose | Dev server | Release build |
| --- | --- | --- | --- | --- | --- |
| `dev` | `.env.dev` | **demo** | Local development / QA without Keycloak | `bun run dev` | ❌ refused by the build |
| `prelive` | `.env.prelive` | keycloak | Pre-production | `bun run dev:prelive` | `bun run build:prelive` |
| `live` | `.env.live` | keycloak | Production | `bun run dev:live` | `bun run build:live` |
| `demo` | `.env.demo` | keycloak | Demo deployment (real Keycloak) | `bun run dev:demo` | `bun run build:demo` |

`bun run build` builds `prelive` (used by `bun run validate`). Any other mode: `bun run build:target <mode>`.

## Demo mode (local development and QA)

```bash
bun install
bun run dev            # = vite --mode dev  (.env.dev sets VITE_AUTH_MODE=demo)
```

Open the URL Vite prints. In Demo mode:

- No Keycloak initialization, login, token refresh or logout redirect.
- Identity is the synthetic **Demo User** (shown in the header/dashboard).
- **No `Authorization` header** is ever sent. Protected backend endpoints therefore answer 401/403 — Demo never impersonates a real user.
- The real route guard, menus and `v-can` run unchanged. Authorization comes from the development-only demo source:
  - default (`VITE_DEMO_PERMISSIONS` unset or `*`): every UI permission is granted, so all pages and actions can be inspected;
  - `VITE_DEMO_PERMISSIONS=demo:a,demo:b` in `.env.dev.local`: only those **synthetic** permissions, to exercise hidden/forbidden states.
- API data comes from `VITE_API_BASE_URL` in `.env.dev` (`http://localhost:8080` today). Point it at a **safe development backend** in `.env.dev.local`; Demo never calls production APIs with a fake identity.

Switching to Keycloak locally: `bun run dev:prelive` (uses pre-live Keycloak), or set `VITE_AUTH_MODE=keycloak` and the three `VITE_KEYCLOAK_*` values in `.env.dev.local`.

> **Do not confuse `bun run dev` with `bun run dev:demo`.** `dev` is Demo *authentication* (no Keycloak).
> `dev:demo` runs the *demo deployment* mode, which uses real Keycloak and redirects to its login page.

## Invalid or missing configuration (development)

Configuration is validated strictly at startup (`src/config/schema.ts`; nothing is defaulted silently).
When a value is missing or invalid, the app shows the Persian configuration error page instead of a
blank screen: it names the variable and the file to fix (`.env.<mode>` or `.env.<mode>.local`) and
never shows the configured value (`src/config/diagnostics.ts`). There is no retry button, because
reloading cannot fix configuration. Fix the file and restart `bun run dev`.

In production builds the page stays generic (no variable or file names). Release builds also reject
invalid configuration at build time (`build/release.ts`), so this page is not expected in a deployment.

Tests: `src/config/diagnostics.spec.ts`, `src/config/runtime.spec.ts`, `src/app/start.spec.ts`.

## Production safety (enforced, not conventions)

| Guard | Where |
| --- | --- |
| A release build validates its mode exactly like the production app; demo auth, missing Keycloak settings, invalid URLs or secret-like variables **fail the build** | `build/release.ts` (Vite plugin) using `src/config/schema.ts` |
| Demo service, demo permission source and demo identity are compiled out of production bundles (`import.meta.env.PROD`) | `src/auth/service.ts`, `src/access/sources.ts` |
| The production app refuses to start in demo mode | `src/config/schema.ts` |
| CI verifies each artifact: mode, Keycloak auth, `release.json`, no demo identity, no `eval`, no source maps | `scripts/verify-release-artifact.mjs`, `.gitlab-ci.yml` |

## Release identification

Every build embeds and publishes `dist/release.json`:

```json
{ "version": "1.2.1", "commit": "c415e4b", "builtAt": "…", "mode": "prelive", "appEnv": "prelive", "authMode": "keycloak" }
```

- `version` — `package.json` (override with `APP_VERSION` in CI if releases are tagged differently).
- `commit` — `CI_COMMIT_SHORT_SHA` in GitLab, otherwise `git rev-parse --short HEAD`.
- In code: `import { appRelease } from '@/config/release'` (for diagnostics and error reports).

## Adding an environment or application variant

1. Create `.env.<name>` from `.env.example` (public values only).
2. Build with `bun run build:target <name>` (the build validates it).
3. Add a CI job: `bun run build:target <name>` then `bun run verify:release <name>`.

No application code changes are needed. Do not branch on environment names in components; read typed values from `runtimeConfig`.

## What the team must still decide and configure

- Real URLs, Keycloak realm/client IDs per environment (kept in `.env.<mode>` or CI variables — this repository does not invent them).
- Whether deployments need **runtime** configuration (one artifact promoted across environments). That requires a deployment contract (e.g. a `config.json` served beside `index.html`); until it exists, one artifact per environment is built.
- A safe development backend (or mock service) for Demo mode data.

### نمودارهای داشبورد در توسعهٔ محلی

در اجرای bun run dev با احراز هویت demo و مرورگر روی localhost یا 127.0.0.1، فقط دو درخواست خواندنی نمودارها از مسیر هم‌مبدأ /__demo_dashboard در Vite عبور می‌کنند. مقدار پیش‌فرض مقصد همان VITE_API_BASE_URL است. اگر این محیط سرویس پست را ندارد، در .env.dev.local مقدار DASHBOARD_API_BASE_URL را برابر آدرس پایهٔ تأییدشدهٔ سرویس توسعه، بدون مسیر services/postservice، قرار دهید و Vite را دوباره راه‌اندازی کنید. این گزینه در کد مرورگر قرار نمی‌گیرد. نشانی محیط عملیاتی یا اطلاعات ورود را وارد نکنید.

در تست محلی هر دو مسیر بالادستی پاسخ 404 دادند. این وضعیت یعنی مسیر یا سرویس در مقصد فعلی موجود نیست. برای تأیید نهایی، در Network باید برای هر دو نمودار پاسخ 200 با JSON معتبر ببینید. نسخه‌های ساخته‌شده، Keycloak، اتصال از شبکه و درخواست‌های وثیقه از مسیر قبلی استفاده می‌کنند.
