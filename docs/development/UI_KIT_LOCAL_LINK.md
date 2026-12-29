# Local UI Kit development link

Test local UI Kit changes in Frontend-Base without bumping, packing or publishing the package.

## How it works

- `package.json` / `bun.lock` keep the **registry** version of `@amirjalili1374/ui-kit`. They are never changed.
- `bun run uikit:link` writes two **git-ignored** files:
  - `ui-kit-link.local.json` — `{ "path": "../UI-kit" }`
  - `tsconfig.ui-kit-link.local.json` — typecheck config pointing at the local UI Kit declarations
- While `ui-kit-link.local.json` exists, the **dev server and Vitest** alias
  `@amirjalili1374/ui-kit` and `@amirjalili1374/ui-kit/dist/style.css` to the local UI Kit
  `dist/` (`build/uiKitLink.ts`). The dev server also allows that folder in `server.fs.allow` (fonts and other
  CSS assets). `vite build`, CI (`CI` set) and `UI_KIT_LINK=0` always use the registry package.
- `resolve.dedupe` in Vite and Vitest shares `vue`, `pinia`, `vuetify`, `vue-router`, `axios` and `vue3-perfect-scrollbar`, so provide/inject,
  the Pinia store and component registration are shared with UI Kit.
- The link uses UI Kit's **built** `dist/` (the same artifact consumers get), not its `src/`:
  UI Kit's `@/` alias would collide with Frontend-Base's.
- Vite configuration imports use explicit `.ts` extensions for compatibility with its native config loader.

Not used: `bun link`, `file:` or `link:` dependencies. They change `node_modules`/manifests, and a
same-version tarball is served from Bun's cache instead of the local build.

## Commands

| Step | Where | Command |
|---|---|---|
| Rebuild UI Kit on every change | UI-kit | `bun run dev:link` (full `build:lib`, then `vite build --watch`) |
| Enable the link | Frontend-Base | `bun run uikit:link` (or `bun run uikit:link <path>`) |
| Show status / freshness | Frontend-Base | `bun run uikit:status` |
| Verify | Frontend-Base | `bun run uikit:verify` — singletons resolve to Frontend-Base, typecheck against local UI Kit types |
| Develop | Frontend-Base | `bun run dev` (prints `⚠ UI Kit: LOCAL link → …`) |
| Disable / restore registry | Frontend-Base | `bun run uikit:unlink`, then restart `bun run dev` |
| Temporarily ignore the link | Frontend-Base | `UI_KIT_LINK=0 bun run dev` |

After `uikit:unlink`, nothing remains: the registry package in `node_modules` is used again.

## Limitations

- The watch build re-emits JavaScript and CSS on change (~0.5 s), and Vite reloads the page. It is not
  component-level HMR. Declarations (`dist/**/*.d.ts`) are regenerated only by a full `build:lib`;
  run `bun run uikit:verify` after changing UI Kit public types.
- The editor (VS Code) keeps using `tsconfig.json`, i.e. the registry types. Use `uikit:verify` for
  local-type checks.
- Unit tests (`vitest`) use the local build when the link is enabled. CI and `UI_KIT_LINK=0` use the registry package.
- Verify the registry dependency before release. On PowerShell, use `$env:UI_KIT_LINK = '0'` to
  test the registry package without deleting the local configuration, then clear the override with
  `Remove-Item Env:UI_KIT_LINK`. Use `bun run uikit:verify` to check the local declarations.

## Checking shared modules

Vite and Vitest use the list in `build/sharedDependencies.ts`. Resolving Axios from the app keeps the app's configured HTTP client separate from the library fallback. Keep registering the scrollbar plugin and supplying the table client. Matching version strings alone do not ensure one physical module across sibling checkouts.

The Vite build checks all emitted JS chunks for multiple physical roots of axios, vue3-perfect-scrollbar or perfect-scrollbar. If it fails, check version compatibility and resolve paths before changing the dependency list. The check uses module IDs under node_modules and cannot detect code already bundled into an opaque library file.

## Modular CSS link

`uiKitCssAliases` maps core and the optional feature imports to the same linked dist in Vite and Vitest. Older linked builds use dist/style.css if core.css is absent. Without the link, the resolver uses the installed package's public exports. It falls back to dist/style.css only if the installed version does not export core.css. Rebuild the library and restart the dev server after changing the set of exported files. Normal release builds still ignore the link.

## JS feature entries

When linked, Vite and Vitest map runtime, utils, chat, pdf-viewer and stepper to the local ESM files. Run `bun run uikit:verify` to refresh the local declaration paths. A package without runtime uses the existing root via src/app/uiKitRuntime.ts. Release builds only use the installed package's exports. Verify root and runtime plugin identity in src/app/plugins.spec.ts before changing the resolver.
