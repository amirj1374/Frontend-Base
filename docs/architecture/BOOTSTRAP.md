# Bootstrap Contract

The target bootstrap is an ordered infrastructure pipeline. Each asynchronous phase must settle before the next phase that depends on it starts.

```mermaid
sequenceDiagram
  participant Entry as main.ts
  participant Config as Runtime config
  participant App as Vue application
  participant Auth as Authentication
  participant Init as Initializers
  participant Plugins as Plugins
  participant DOM as Browser DOM
  Entry->>Config: Validate public runtime values
  Entry->>App: Create application and Pinia
  Entry->>Auth: Initialize configured mode
  Auth-->>Entry: Authenticated, unauthenticated, or failed
  Entry->>Init: Await required initialization
  Init-->>Entry: Ready or failed
  Entry->>Plugins: Register Router, Vuetify, directives, globals
  Entry->>DOM: Mount once
```

Configuration failure and required initialization failure stop normal mounting and use the fatal infrastructure path. An unauthenticated result follows the authentication contract. Optional initialization may permit explicitly documented degraded operation; failures must not be swallowed.

Global initialization is distinct from page loading. Its stable lifecycle is `not-started → initializing → ready | failed`; retries, if implemented, return through `initializing`. Route guards must wait on the same real completion promise rather than invoking a no-op wait.

Business preload implementations and data contracts remain business-owned and are not changed by this architecture.

## Current entry points

- `src/main.ts` loads `src/app/bootstrap.ts` through `startApplication` so errors during module
  evaluation can reach the fatal view.
- `bootstrapApplication` installs Pinia, then awaits session startup and the initializer under
  `runApplicationInitialization`. The default extra initializer is currently empty.
- Session startup awaits the access source. A source failure leaves the access store in `error` so
  protected routes deny access. It does not prevent the application shell from mounting.
- The application installs the router and the remaining plugins after initialization. The route guard
  awaits access readiness for protected routes. Tests live in `src/app/` and `src/router/guard.spec.ts`.

## On-demand components

registerApplicationPlugins registers Vue3PersianDatetimePicker under its existing global name. Vue loads the picker at first render. Keep the import dynamic like the chart wrapper. The print directive still installs synchronously. The release performance check expects the picker in a separate chunk.

The local UI Kit remembers an early calendar icon click while the chunk loads. The older registry implementation can require another click on a cold connection. Test both initial load and reuse with src/app/plugins.spec.ts and the asynchronous icon cases with the UI Kit ShamsiDatePicker tests.

registerApplicationPlugins calls installTableClient for the current app before router installation. This leaves other Vue applications and the global Axios fallback untouched. The registry fallback is documented in [HTTP and errors](HTTP_AND_ERRORS.md#table-transport).

## Vuetify registration

The application and test Vite configurations import statically referenced Vuetify tags and directives on demand. The plugin still supplies themes, defaults, SVG aliases and RTL settings. Import a component explicitly for runtime dynamic component selection. A tag name composed at runtime is invisible to the template auto-import pass. Avoid registering entire component or directive namespaces.

## UI Kit runtime

App.vue, plugin installation and table client injection share the small surface at `@/app/uiKitRuntime`. Vite resolves it to the package runtime entry when available. The file itself re-exports from the root for older packages and supplies the compatible TypeScript surface. Keep components and optional renderers out of this module. Components continue using the same UI Kit context, Pinia store and table client key.
