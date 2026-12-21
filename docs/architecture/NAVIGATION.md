# Navigation (sidebar, menu search, favorites/recents, breadcrumbs)

One navigation tree feeds every navigation surface. Banking menu definitions and authorization stay
here; the reusable behavior and UI come from UI Kit (`@amirjalili1374/ui-kit` navigation exports).

## Where things live

| Concern | Location |
|---|---|
| Production menu definitions | `src/navigation/menu.ts` (`productionNavigation`) |
| Page permissions (single source, also used by the route guard) | `src/config/pageAccess.ts` |
| Navigation context (index, active page, breadcrumb trail, history) | `src/navigation/useAppNavigation.ts` (provided by `FullLayout.vue`) |
| Sidebar | `layouts/full/vertical-sidebar/VerticalSidebar.vue` → UI Kit `AppNavPanel` |
| Menu search (Ctrl+K / Cmd+K) | `layouts/full/vertical-header/VerticalHeader.vue` → UI Kit `AppCommandPalette` |
| Breadcrumbs | `FullLayout.vue` → UI Kit `AppNavBreadcrumbs` |
| Horizontal header menu | `navIndexToMenu()` (same index) |
| DEV-only stress fixture | `src/navigation/devNavigationFixture.ts` + `/dev/navigation/*` → `views/dev/NavigationFixturePage.vue` |

## Adding migrated WPF menus

Add explicit `NavNode` entries to `productionNavigation`:

- `id`: stable and unique, never reused (favorites/recents store it).
- `title`: Persian label; `aliases`: other names users search for (e.g. the WPF screen title).
- `to`: route path; groups have no `to`. `order`: position among siblings.
- **No permission strings in the menu.** Add the route to `PAGE_REQUIRED_PERMISSION` in `pageAccess.ts`;
  menu, search, favorites and breadcrumbs then follow the same rule as the route guard. Do not invent
  permission strings (see PERMISSIONS.md).

## Behavior

- **Sidebar:** one level at a time (modules → groups → pages) with a back header; opens the level of the
  current page; rail mode shows module icons; mobile uses the existing temporary drawer and closes on navigation.
- **Search:** titles, aliases and full paths; Persian/Arabic letters, Persian/Arabic/Latin digits and ZWNJ are
  normalized; arrows, Enter, Escape; results show the full path; only permitted pages appear.
- **Favorites/recents:** pin from search results; shown when the search is empty. Stored in `localStorage`
  under `ui-kit:nav-history:v1:<authMode>:<hashed user id>` — ids and timestamps only, no titles, routes or
  business data; users and DEMO sessions are isolated; entries the user can no longer see are hidden.
- **Breadcrumbs:** built from the menu hierarchy of the current route (deep routes such as `/x/123/edit`
  match their menu entry); routable ancestors are links; a deep route can add its own title with
  `meta.title`. Hidden on the dashboard root.

## DEV fixture

Loaded only when `import.meta.env.DEV` and the auth mode is `demo` (`bun run dev`). ~460 synthetic pages,
up to 5 levels, no permissions, labelled «نمونه منوهای توسعه». The fixture route exists only in
development builds.

## Release dependency

These components ship in the next UI Kit version. Until that release is approved and Frontend-Base pins
it, Frontend-Base typechecks, tests and builds only with the local UI Kit link
(`docs/development/UI_KIT_LOCAL_LINK.md`); a clean CI checkout against the registry 1.10.42 will fail.
