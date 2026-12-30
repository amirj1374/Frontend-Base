# Navigation (sidebar, header menubar, menu search, favorites/recents, breadcrumbs)

One navigation tree feeds every navigation surface. Banking menu definitions and authorization stay
here; the reusable behavior and UI come from UI Kit (`@amirjalili1374/ui-kit` navigation exports).

## Where things live

The authenticated collateral group includes `/collateral/register` and `/collateral/assign`. Each route owns its breadcrumb and starts a fresh draft. No customer or file identifiers are passed in the URL.

The lending menu links to `/lending/products` and `/lending/facility-basic-info`. The latter uses the WPF title «مدیریت مطالبات» and search alias «اطلاعات پایه تسهیلات». Both follow the authenticated business layout. No lending-specific action permissions have been supplied. The existing due/overdue report mappings under `/facilities` do not establish product-management permissions. Backend authorization remains necessary.


| Concern | Location |
|---|---|
| Production menu definitions | `src/navigation/menu.ts` (`productionNavigation`) |
| Reusable menu icons | `src/navigation/menuIcons.ts` (`menuIcons`) |
| Page permissions (single source, also used by the route guard) | `src/config/pageAccess.ts` |
| Navigation context (index, active page, breadcrumb trail, history) | `src/navigation/useAppNavigation.ts` (provided by `FullLayout.vue`) |
| Sidebar (expandable tree) | `layouts/full/vertical-sidebar/VerticalSidebar.vue` → UI Kit `AppNavPanel` |
| Adaptive sidebar width | `src/navigation/sidebarWidth.ts` (`adaptiveSidebarWidth`) |
| Horizontal header menu (cascading flyouts) | `VerticalHeader.vue` → UI Kit `AppNavMenuBar` in AppHeader's `#navigation` slot |
| Menu search (Ctrl+K / Cmd+K) | `VerticalHeader.vue` → UI Kit `AppNavSearch` (inline, md and up) and `AppCommandPalette` (below md) |
| Breadcrumbs | `FullLayout.vue` → UI Kit `AppNavBreadcrumbs` |
| DEV-only stress fixture | `src/navigation/devNavigationFixture.ts` + `/dev/navigation/*` → `views/dev/NavigationFixturePage.vue` |
| DEV-only Adaptive Form showcase | `/dev/adaptive-form` → `views/dev/AdaptiveFormShowcase.vue` (fixture entry «نمایش فرم تطبیقی») |

Pages using UI Kit `BaseBreadcrumb` inherit compact title and list margins from `FullLayout`, keeping the
page heading and breadcrumb card at a consistent height. FullLayout resets the workspace scroll position when the route path changes so the next breadcrumb stays visible below the header.
When a DataTable action bar follows this card directly, the layout adds spacing above and below the bar.

## Adding migrated WPF menus

The lending menu includes `lending.approval` at `/lending/approval-request`. Its page owns the breadcrumb and uses the navigation trail.

Add explicit `NavNode` entries to `productionNavigation`:

- `id`: stable and unique, never reused (favorites/recents store it).
- `title`: Persian label; `aliases`: other names users search for (e.g. the WPF screen title).
- `to`: route path; groups have no `to`. `order`: position among siblings.
- `icon`: optional component from `menuIcons` (for example `menuIcons.report`); add a reusable name
  to `menuIcons.ts` when needed. Missing icons get `menuIcons.default` when the tree is prepared.
  UI Kit 1.11.0 supports icons for both groups and pages at every depth.
- **No permission strings in the menu.** Add the route to `PAGE_REQUIRED_PERMISSION` in `pageAccess.ts`;
  menu, search, favorites and breadcrumbs then follow the same rule as the route guard. Do not invent
  permission strings (see PERMISSIONS.md).

Register the page's route in the router and add its Persian label to `src/messages.ts`, then add a node
under the appropriate parent, for example:

```ts
{ id: 'section.page', title: messages.section.page, to: '/section/page', icon: menuIcons.report }
```

This example is illustrative: use an existing messages key, real route and approved access requirement.

The lending menu links to `/lending/approval-view` and `/lending/loan-file`. Both use the shared loan selector and the existing authentication policy. The search mode in approval registration offers both views without moving customer identifiers into URLs.

Customer obligations and guarantees use separate authenticated menu entries at `/lending/customer-obligations` and `/lending/customer-guarantees`. They share the inquiry page and keep customer numbers out of the route.

## Behavior

All surfaces read the same permission-filtered `NavIndex` (`useAppNavigation()`): there is no second menu
registry, and the route guard, menu, search, favorites and breadcrumbs follow the same `pageAccess.ts` rule.

Sidebar page links and horizontal menu page links support native Ctrl/Cmd-click and middle-click to open
another tab. Each tab starts the application independently and goes through the normal authentication and
authorization checks. The browser title follows the permitted menu entry, or a more specific route
`meta.title` for a detail route; it falls back to the application title when no entry matches. Titles must
be static Persian labels and must not contain customer data. Search results currently navigate in the same tab.

- **Sidebar (vertical orientation):** an expandable tree. Modules and groups expand in place
  (`aria-expanded`); the current page's ancestors are always expanded and highlighted, and the active
  page is scrolled into view. Parents show a child count and one chevron: collapsed points to the reading
  end (left in RTL, right in LTR), expanded points down; leaves have no chevron. Indent is 16px per level
  (capped at four), with guide lines tinted along the active path. Long labels wrap. Rail mode shows module
  icons; choosing one widens the drawer. Below 1280px the drawer is a temporary overlay that closes on
  navigation.
- **Adaptive sidebar width:** the drawer follows the deepest *visible* level (`AppNavPanel` emits
  `depth-change`): base widths of 280 / 320 / 360 / 400 / 440px for levels 1–5. On desktop, the shell subtracts 48px (88px for precision), with a 232px minimum. Overlay widths keep the full base values. The width is capped at 30% of the viewport
  on desktop (≥1280px, where the drawer pushes the content), 60% on tablets and 90% on phones (overlay
  drawers). It shrinks again when groups collapse. Vuetify animates the drawer width and `v-main` padding
  and turns both off for `prefers-reduced-motion`.
- **Header menubar (horizontal orientation, ≥1280px):** WAI-ARIA menubar with cascading flyouts to any depth.
  Modules open a dropdown below the header; parents open an adjacent flyout (toward the left in RTL, the
  right in LTR), flipped or clamped to the viewport; panels scroll internally (max 70vh). Click or
  Enter/Space opens and closes; hover switches between open menus; arrows follow the reading direction;
  Escape or the back arrow returns to the parent; Tab or an outside click closes everything. The active
  page's module and ancestors are highlighted. More than six top-level modules go to a «بیشتر» menu.
  Below 1280px the menubar is hidden and the header's menu button opens the sidebar drawer (the
  same tree). Switching orientation keeps the active page and its expanded path.
- **Search:** always-visible header field from md up; Ctrl+K / Cmd+K focuses it, and below md it opens the
  compact palette. The shortcut matches the physical K key (`event.code === 'KeyK'`), so it also works
  with the Persian layout (`event.key` is «ن»). It is registered once, in the capture phase, and calls
  `preventDefault()` synchronously, so the browser's own Ctrl+K (address-bar search) never runs.
  Shift/Alt combinations, IME composition and plain typing are not intercepted. The matcher is UI Kit
  `isNavSearchShortcut`. Search covers titles, aliases and full paths; Persian/Arabic letters,
  Persian/Arabic/Latin digits and ZWNJ are normalized; arrows, Enter and Escape work; only permitted pages appear.
- **Favorites/recents:** pin from search results; shown when the search is empty. Stored in `localStorage`
  under `ui-kit:nav-history:v1:<authMode>:<hashed user id>` — ids and timestamps only, no titles, routes or
  business data; users and DEMO sessions are isolated; entries the user can no longer see are hidden.
- **Breadcrumbs:** built from the menu hierarchy of the current route (deep routes such as `/x/123/edit`
  match their menu entry). Routable ancestors are links; route-less groups are plain text; the current
  page is a highlighted, non-interactive segment with `aria-current="page"`. Paths longer than four
  segments collapse the middle into a «…» button whose menu lists every hidden ancestor. Long labels
  truncate with the full text in `title`; chevron separators follow the reading direction. A deep route can
  add its own title with `meta.title`. Hidden on the dashboard root.

## DEV fixture

Loaded only when `import.meta.env.DEV` and the auth mode is `demo` (`bun run dev`). ~480 synthetic pages,
five levels (including the «نمونه منوهای توسعه» root), one module with very long Persian labels, and no
permissions. It also links the Adaptive Form showcase. The fixture and showcase routes exist only in
development builds.

## Release dependency

The application pins UI Kit 2.0.1 from npm, which provides the navigation and Adaptive Form
exports used by the application. The [local UI Kit link](../development/UI_KIT_LOCAL_LINK.md) is available
for development; CI and release builds use the version pinned in `package.json` and `bun.lock`.

### باز شدن منوی فشرده

در دسکتاپ، `VerticalSidebar` عرض مقصد را از `adaptiveSidebarWidth` به `--drawer-width` می‌دهد. حداقل عرض درخت با کسر خط کناری و فاصلهٔ قاب تعیین می‌شود. به این ترتیب هنگام تغییر عرض کشو متن فارسی دوباره حرف‌به‌حرف شکسته نمی‌شود. شکست طبیعی عنوان‌های بلند حفظ می‌شود. محوشدن تدریجی فقط با اجازهٔ حرکت فعال است.

برای بررسی، در عرض ۱۲۸۰ پیکسل و بالاتر منو را چند بار سریع باز و بسته کنید. ارتفاع هر عنوان هنگام باز شدن نباید از ارتفاع نهایی آن بیشتر شود. جای نشانگر مسیر، قاب ۲۰ پیکسلی سبک گرد و شیشه‌ای و باز شدن از طریق آیکن منو را هم بررسی کنید. در موبایل کشو همچنان روی محتوا باز می‌شود.
