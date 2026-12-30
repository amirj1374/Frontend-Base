# Local UI Kit development link

Test local UI Kit changes in Frontend-Base without bumping, packing or publishing the package.

## How it works

- `package.json` / `bun.lock` keep the **installed** version of `@amirjalili1374/ui-kit`. They are never changed.
- `bun run uikit:link` writes two **git-ignored** files:
  - `ui-kit-link.local.json` — `{ "path": "../UI-kit" }`
  - `tsconfig.ui-kit-link.local.json` — typecheck config pointing at the local UI Kit declarations
- While `ui-kit-link.local.json` exists, the **dev server and Vitest** alias
  `@amirjalili1374/ui-kit` and `@amirjalili1374/ui-kit/shell.css` to the local UI Kit
  `dist/` (`build/uiKitLink.ts`). The dev server also allows that folder in `server.fs.allow` (fonts and other
  CSS assets). `vite build`, CI (`CI` set) and `UI_KIT_LINK=0` always use the installed package.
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
| Disable / restore installed | Frontend-Base | `bun run uikit:unlink`, then restart `bun run dev` |
| Temporarily ignore the link | Frontend-Base | `UI_KIT_LINK=0 bun run dev` |

After `uikit:unlink`, nothing remains: the installed package in `node_modules` is used again.

## Limitations

- The watch build re-emits JavaScript and CSS on change (~0.5 s), and Vite reloads the page. It is not
  component-level HMR. Declarations (`dist/**/*.d.ts`) are regenerated only by a full `build:lib`;
  run `bun run uikit:verify` after changing UI Kit public types.
- The editor (VS Code) keeps using `tsconfig.json`, i.e. the installed types. Use `uikit:verify` for
  local-type checks.
- Unit tests (`vitest`) use the local build when the link is enabled. CI and `UI_KIT_LINK=0` use the installed package.
- Verify the installed dependency before release. On PowerShell, use `$env:UI_KIT_LINK = '0'` to
  test the installed package without deleting the local configuration, then clear the override with
  `Remove-Item Env:UI_KIT_LINK`. Use `bun run uikit:verify` to check the local declarations.

## Checking shared modules

Vite and Vitest use the list in `build/sharedDependencies.ts`. Resolving Axios from the app keeps the app's configured HTTP client separate from the library fallback. Keep registering the scrollbar plugin and supplying the table client. Matching version strings alone do not ensure one physical module across sibling checkouts.

The Vite build checks all emitted JS chunks for multiple physical roots of axios, vue3-perfect-scrollbar or perfect-scrollbar. If it fails, check version compatibility and resolve paths before changing the dependency list. The check uses module IDs under node_modules and cannot detect code already bundled into an opaque library file.

## Feature entries

The default dependency is @amirjalili1374/ui-kit@1.15.0 from npm. No sibling repository is required. Use bun install --frozen-lockfile on a clean checkout. Vite and Vitest in linked mode resolve inputs, shared, loading, layout, table, forms, runtime, utils, chat, pdf-viewer, stepper, form-tools, shell.css and feature styles from the same local build. Rebuild before linking and restart Vite after changing exports. Run bun run uikit:verify for local declarations. Release builds always use the installed package.

The current local build also needs inputs, shared and loading (ES modules and declarations). Rebuild the sibling kit before enabling the link. Run bun run uikit:verify to refresh the ignored type mappings. CI and normal release builds keep using the installed package.
