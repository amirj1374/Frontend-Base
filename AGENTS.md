# Frontend-Base — agent entrypoint

Persian-only, RTL Vue 3 + Vuetify + Pinia + Vite application (Bun). Consumes the generic component
library `@amirjalili1374/ui-kit` (separate repository `../UI-kit`). Authentication: Keycloak, plus a
development-only Demo mode. Canonical knowledge base: `docs/` (index: `docs/README.md`).

## How to work on a task

1. Read this file only, then pick the subsystem below.
2. Open only that subsystem's doc, then its source files and their direct consumers.
3. Verify the doc against the current code before changing behavior (docs can lag; code wins).
4. Run the subsystem's tests, then the gates in `docs/development/TESTING.md`.
5. Update the subsystem doc (and `docs/README.md` if you add a doc) in the same change.

## Subsystem map

| Subsystem | Doc | Source | Tests |
|---|---|---|---|
| Startup, bootstrap | `docs/architecture/BOOTSTRAP.md` | `src/main.ts`, `src/app/*` | `src/app/*.spec.ts` |
| Configuration, env modes, release guard | `docs/development/ENVIRONMENTS.md` | `src/config/*`, `build/release.ts`, `scripts/verify-release-artifact.mjs` | `src/config/*.spec.ts` |
| Authentication (Keycloak/Demo) | `docs/architecture/AUTHENTICATION.md` | `src/auth/*`, `src/plugins/key-clock.ts`, `src/stores/auth.ts` | `src/auth/*.spec.ts`, `src/stores/auth.spec.ts` |
| Authorization, routes, menu | `docs/architecture/PERMISSIONS.md` | `src/access/*`, `src/stores/access.ts`, `src/router/*`, `src/config/pageAccess.ts`, `src/directives/v-can.ts`, `src/layouts/full/vertical-sidebar/sidebarItem.ts` | `src/access/*.spec.ts`, `src/router/*.spec.ts`, `src/stores/access.spec.ts` |
| Navigation (sidebar, Ctrl+K search, favorites/recents, breadcrumbs) | `docs/architecture/NAVIGATION.md` | `src/navigation/*`, `src/layouts/full/*` | `src/navigation/*.spec.ts` |
| HTTP client, errors | `docs/architecture/HTTP_AND_ERRORS.md` | `src/services/axiosInstance.ts`, `src/errors/*`, `src/app/fatalError.ts` | `src/services/*.spec.ts`, `src/errors/*.spec.ts` |
| Forms, validation | `docs/development/FORMS.md` | `src/forms/*` | `src/forms/*.spec.ts` |
| Loading overlay | `docs/development/LOADING.md` | `src/loading/*`, `src/components/loading/*` | same folders |
| Messages (Persian) | — | `src/messages.ts` | `src/messages.spec.ts`, `src/quality/*` |
| Layout, Customizer, UI Kit usage | `docs/UI_KIT.md` | `src/layouts/full/*`, `src/app/plugins.ts`, `src/plugins/vuetify.ts` | browser checklist |
| Local UI Kit link | `docs/development/UI_KIT_LOCAL_LINK.md` | `build/uiKitLink.ts`, `scripts/ui-kit-link.mjs` | `bun run uikit:verify` |
| Quality, CI | `docs/development/CODE_QUALITY.md`, `docs/development/TESTING.md` | `eslint.config.js`, `.prettierrc`, `.gitlab-ci.yml` | `bun run validate` |

## Non-negotiables

- Do not invent banking permissions, roles, claims or policies.
- Persian-only UI text from `src/messages.ts`; RTL layout.
- Demo mode is development-only; production stays Keycloak-only and fail-closed.
- Keep `bun.lock` committed; never commit `*.local.json` link files, secrets or `.env*.local`.
- Open decisions and known limitations are listed in the relevant `docs/` file (search for "Pending decision").

## Model selection (owner preference; never overrides system or tool restrictions)

- **Opus** (configured as Claude Opus 5.5, `claude-opus-5-5`): architecture decisions, major refactoring,
  authentication/authorization, shared UI Kit infrastructure, security-sensitive changes, complex debugging.
- **Fable** (owner's default `claude-fable-5-1`; this build also lists `claude-fable-5-2`): application
  pages (e.g. Collateral / وثیقه), Adaptive Form integration, Vue components, styling, routine CRUD.
- Escalate a page-level task to Opus only when it turns into one of the Opus categories above.
- The active session model is switched by the user (`/model <id>`); an agent must not claim a switch it
  cannot verify. Subagents may be started with a `fable`/`opus` model alias where the tool supports it.
