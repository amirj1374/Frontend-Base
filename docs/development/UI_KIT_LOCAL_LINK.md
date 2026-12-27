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
- `resolve.dedupe` keeps one copy of `vue`, `pinia`, `vuetify` and `vue-router`, so provide/inject,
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
