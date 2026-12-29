# Development Guide

## Toolchain

Package manager: **Bun 1.4.0** (`packageManager` in `package.json`) with the committed `bun.lock`; install
with `bun install --frozen-lockfile`. Node `22.12.0` (`.nvmrc`; engines `^20.19.0 || >=22.12.0`) runs
Vite/Vitest/vue-tsc. Do not use npm/yarn/pnpm or regenerate the lockfile during ordinary setup.

Copy `.env.example` to the mode-specific Vite file needed locally and replace placeholders. Never commit credentials or client secrets. Vite browser variables are public.

## Commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Development server, Demo authentication (no Keycloak) |
| `bun run dev:demo` | Development server with the demo deployment's Keycloak settings |
| `bun run lint:check` / `bun run lint:fix` | Lint gate / apply lint fixes |
| `bun run format:check` / `bun run format` | Prettier gate / apply formatting (`src/`) |
| `bun run typecheck` | Check Vue, TypeScript and the Vite config |
| `bun run test` / `bun run test:coverage` | Unit tests / with coverage |
| `bun run build` | Typecheck and build `prelive` (same as `build:prelive`) |
| `bun run build:live` | Typecheck and build `live` |
| `bun run verify:release <mode>` | Check a built artifact (no demo identity, no maps/eval, `release.json`) |
| `bun run validate` | lint, format check, typecheck, coverage, prelive build, release check |

Details: [Testing](development/TESTING.md), [Code quality](development/CODE_QUALITY.md).

## Change boundaries

- Infrastructure may improve startup, Router, authentication, authorization, HTTP, configuration, validation, testing, and build reliability.
- Do not change domain endpoints, DTOs, filters, statuses, permissions, workflows, or page behavior as infrastructure cleanup.
- Consume `@amirjalili1374/ui-kit` through the public exports of the pinned package (see [UI Kit](UI_KIT.md)). Do not use sibling-source imports or unreleased platform providers.
- Preserve the injected application Axios instance at every DataTable integration.
- Add characterization tests before changing redirects, auth selection, refresh, permission resolution, initializer completion, or fatal-error behavior.

## CI and review

GitLab CI runs a frozen Bun install, lint + format check, typecheck, tests, coverage, and live/prelive builds with release verification. A merge is not ready if any required gate fails. Review generated dependency changes separately, never run forced audit fixes (`bun audit fix --latest` crosses majors), and do not combine unrelated user work with infrastructure commits.

See [Infrastructure](architecture/INFRASTRUCTURE.md), [Bootstrap](architecture/BOOTSTRAP.md), [Authentication](architecture/AUTHENTICATION.md), [HTTP and errors](architecture/HTTP_AND_ERRORS.md), and [Permissions](architecture/PERMISSIONS.md). Forms follow the [Forms and Validation Standard](development/FORMS.md); loading states follow the [Loading Conventions](development/LOADING.md); environments, Demo mode and releases follow [Environments, Builds and Releases](development/ENVIRONMENTS.md).

For clean-checkout setup, promotion gates, environment smoke checks, known risks, and ownership after handoff, follow the [Team Delivery Runbook](DELIVERY.md).
