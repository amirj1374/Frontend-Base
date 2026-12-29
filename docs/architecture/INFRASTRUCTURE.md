# Frontend Infrastructure

This document describes the infrastructure boundary of `vosool-frontend`. Business endpoints, DTOs, filters, permissions, workflows, and page behavior are outside this boundary.

## Ownership

The application owns Vue, Router, Pinia, Vuetify, authentication, authorization policy, runtime configuration, and its Axios transport. `@amirjalili1374/ui-kit` supplies reusable presentation components. Consume it through package-root exports and its documented CSS export; never import sibling repository source.

```mermaid
flowchart TD
  Env["Vite environment"] --> Config["Typed runtime config"]
  Config --> Bootstrap["Application bootstrap"]
  Bootstrap --> Auth["Authentication mode"]
  Bootstrap --> Plugins["Pinia, Router, Vuetify, directives"]
  Auth --> HTTP["Application Axios transport"]
  Plugins --> Shell["Application shell"]
  HTTP --> Domain["Domain services"]
  UI["Published UI Kit"] --> Shell
```

## Runtime configuration

`src/config/runtime.ts` is the typed boundary for new infrastructure. It validates the API URL, authentication mode, and Keycloak settings, normalizes URL formatting, rejects demo/development authentication in production, and exposes no secrets.

Supported browser variables are:

- `VITE_API_BASE_URL`
- `VITE_BASE_URL`
- `VITE_AUTH_MODE`
- `VITE_KEYCLOAK_URL`
- `VITE_KEYCLOAK_REALM`
- `VITE_KEYCLOAK_CLIENT_ID`
- `VITE_CUSTOMIZER_ENDPOINT`
- `VITE_DEV_PERMISSION_BYPASS` (development only)
- `VITE_DEMO_PERMISSIONS` (development-only Demo permission source)
- `VITE_DEBUG`
- `VITE_APP_TITLE`
- `VITE_APP_ENV`
- `VITE_PORT` (development server only)

All `VITE_*` values are visible to browser users. A Keycloak public client ID is configuration; a client secret must never be stored in this repository or CI variables.

## Infrastructure contracts

- Authentication modes are `keycloak` and `demo`. Release builds require Keycloak.
- The consumer Axios singleton remains the canonical transport and continues to be injected into UI Kit DataTables.
- Backend authorization is mandatory. Frontend permissions control presentation only.
- Initialization exposes explicit `not-started`, `initializing`, `ready`, and `failed` states. It does not report ready before awaited work completes, and concurrent initialization calls share the same in-flight work.
- Browser history base paths come from validated application configuration.

## CI

GitLab CI installs from `bun.lock` with `bun install --frozen-lockfile`, then runs lint, formatting checks, type checking, tests, coverage, and live/prelive builds with artifact verification. It retains coverage and production build artifacts temporarily. See [Environments](../development/ENVIRONMENTS.md) for mode configuration.

There are no deployment, publication, tagging, or release jobs in this foundation.

## Known limitations

- Authentication, Router, HTTP errors, permissions, and bootstrap are implemented and described in their focused architecture documents.
- The pinned UI Kit and the local working copy can differ. The local table supports cancellable reads and explicit refresh outcomes. Check both using the [local link](../development/UI_KIT_LOCAL_LINK.md) before upgrading. The local library also supports explicit client/server ordering and pagination, and resets stale state on resource or client changes. See [UI Kit usage](../UI_KIT.md).
- Real-browser and deployment validation are not part of the current unit-test pipeline.
- No SSR support is claimed.
