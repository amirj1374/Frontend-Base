# Testing and verification

## Commands

| Check | Command | CI job |
|---|---|---|
| Install (reproducible) | `bun install --frozen-lockfile` | all jobs |
| Lint | `bun run lint:check` | `lint` |
| Format | `bun run format:check` | `lint` job |
| Typecheck (app + Vite config) | `bun run typecheck` | yes |
| Unit/component tests | `bun run test` | `test:run` |
| Coverage | `bun run test:coverage` | yes |
| Release build + artifact check | `bun run build:prelive && bun run verify:release prelive` (same for `live`) | yes |
| Everything above (prelive) | `bun run validate` | — |
| Against the local UI Kit | `bun run uikit:verify` (see UI_KIT_LOCAL_LINK.md) | — |

Tests live next to the code (`src/**/*.spec.ts`, Vitest + happy-dom). Key suites:

| Subsystem | Tests |
|---|---|
| Config / env | `src/config/runtime.spec.ts`, `src/config/diagnostics.spec.ts` |
| Bootstrap / startup | `src/app/bootstrap.spec.ts`, `src/app/start.spec.ts` |
| Auth | `src/auth/service.spec.ts`, `src/stores/auth.spec.ts` |
| Authorization | `src/access/*.spec.ts`, `src/stores/access.spec.ts`, `src/router/guard.spec.ts`, `src/composables/useAccess.spec.ts` |
| HTTP | `src/services/axiosInstance.spec.ts` |
| Errors | `src/errors/*.spec.ts`, `src/views/pages/maintenance/error/Error401Page.spec.ts` |
| Forms / validation | `src/forms/*.spec.ts` |
| Navigation and drawer width | `src/navigation/*.spec.ts` |
| Loading | `src/loading/blockingLoader.spec.ts`, `src/components/loading/AppBlockingLoader.spec.ts` |
| Persian-only guard | `src/quality/persianOnly.spec.ts`, `src/messages.spec.ts` |

Components that import the UI Kit package entry need `vi.mock('@amirjalili1374/ui-kit', …)` in unit
tests (the package entry imports CSS that Node cannot load); see `Error401Page.spec.ts`.

## Integration with a new UI Kit build (without publishing)

1. Quick loop: the local link (`UI_KIT_LOCAL_LINK.md`) + `bun run uikit:verify` + browser check.
2. Test an unpublished tarball only in a disposable copy. For a released version, verify npm view @amirjalili1374/ui-kit@2.0.1 dist.integrity and run bun add --exact @amirjalili1374/ui-kit@2.0.1 (replace the version for later upgrades). Keep package.json and bun.lock together. Confirm the lock integrity matches npm, then run bun install --frozen-lockfile, bun run uikit:status and bun run validate with the link disabled. Keep archives out of Git.

## Browser verification (manual checklist)

Use an isolated browser profile (e.g. a fresh Chrome profile or Playwright with a temporary context).
Start `bun run dev` (Demo auth, no Keycloak). Check:

1. `/`: dashboard renders, layout is RTL, all text Persian, header shows the Demo User, no Keycloak
   requests. Expected console noise: `[DEV] Frontend permission bypass is active` (if enabled) and
   refused calls to `VITE_API_BASE_URL` when no development backend runs.
2. `/components`: DataTable shows rows and `1–N / N رکورد`; create dialog — amount `1234567` shows
   `1,234,567`, typed `0` shows `0`; saving adds a row; edit dialog shows an existing `0`.
3. "نمایش لودینگ" shows the blocking overlay (`role=status`, `aria-live=polite`) and hides it;
   repeat with reduced motion enabled.
4. Palette button → Customizer: switch every font in the "فونت" tab; text must change and no font
   request may fail (DevTools → Network).
5. `/error/403` and an unknown path show the 403/404 pages.
6. Invalid configuration: `VITE_API_BASE_URL=x bun run dev` → Persian configuration page naming
   `VITE_API_BASE_URL` and `.env.dev`, without the value and without a retry button.
7. Keycloak (`bun run dev:prelive` or `dev:demo`): the browser is redirected to the Keycloak login
   page; full login requires real credentials.
8. Navigation with the local UI Kit: open a deep `/dev/navigation/*` entry from the sidebar and
   check the active path and drawer width. Switch to «منوی بالایی» in the Customizer's «سبک» tab,
   apply the change and check nested menus with the keyboard. Below the desktop breakpoint, check the
   temporary drawer. Search with Ctrl/Cmd+K using Persian and Latin keyboard layouts, then pin and
   revisit a result and check breadcrumbs.
9. Adaptive Form with the local UI Kit: open `/dev/adaptive-form`, enter sample values and trigger a
   required-field error. Apply each of the four form layouts and verify values and errors are retained.
   In step mode, verify an invalid section prevents advancing. Check dependent province/city fields,
   successful demo submission and reset.

## Session, retry and list regression tests

Run `bunx vitest run src/app/bootstrap.spec.ts src/router/watchRouteAccess.spec.ts src/services/axiosInstance.spec.ts src/services/modules/collateral.spec.ts src/views/collateral/BasicInformation.spec.ts`. These cover changed and duplicate claims, revocation on an active route, mixed replay policies, cancellation, invalid payloads and a successful POST followed by a failing GET. Run the full suite with the pinned package, then use [local linking](UI_KIT_LOCAL_LINK.md) to verify types and rerun tests against fresh UI Kit dist. Restore the original link state. Release builds use the pinned version.

## Reactive UI and lookup sources

Run `bunx vitest run src/directives/v-can.spec.ts src/components/common/LookupField.spec.ts`. Verify pending, granted, revoked and failed access, changing requirements, teardown, protected slot lifecycle and a lookup URL change before confirmation. Run against both the pinned package and the local library. Table mode and source race tests live in UI Kit under tests/data-table-v2/modes-and-source.spec.ts.

## Startup budget

After a prelive or live build run bun run perf:check (optional first argument is the output directory). Validation and both GitLab builds run the check. It counts HTML scripts and preloads plus bootstrap and their static JS imports once, and CSS linked in HTML. The legacy budgets are 395,000 JS and 82,000 CSS bytes compressed with Bun gzip. See the runtime split limits below. The picker must remain a dynamic import outside that graph. Recheck the scanner when changing Vite output names or paths.

On the same prelive build with the installed UI Kit, phase 3.1 moved startup JS from 518,797 to about 452,540 bytes. CSS stayed at 90,839 bytes. These figures exclude later layout and route chunks, fonts and API responses. The picker still downloads when rendered. See BasicInformation.spec.ts for the separate collateral paging and option reuse checks.

### Vuetify imports

With the registry UI Kit installed, using the existing vite-plugin-vuetify auto-imports instead of registering the whole component and directive catalog reduced prelive startup gzip from 453,779 to 370,383 JS bytes and from 90,839 to 76,484 CSS bytes. The budgets allow headroom while catching a return to the previous totals. TableExamples.spec.ts exercises the real application Vuetify plugin and the table examples. Run both installed and linked tests after changing framework imports.

### بازآزمایی جدول با اتصال محلی

با bun run uikit:status و bun run uikit:verify اتصال و تایپ‌ها را بررسی کنید. در /components الگوی «فرم و ثبت اختصاصی» را باز کنید. ورودی خالی باید خطا بدهد و ثبت عنوان معتبر باید یک ردیف اضافه کند. Console نباید هشدار مربوط به fieldErrors داشته باشد. در تست کنترل‌شدهٔ وثیقه یک پاسخ 422 برای هر دو شناسه شبیه‌سازی کنید، شناسهٔ گروه را ویرایش کنید و بعد از پایان انیمیشن فقط خطای نوع وثیقه باید باقی بماند. برای این تست هیچ ثبت واقعی لازم نیست.

برای تست صفحه‌بندی سمت سرور و حافظه از bun run perf:table در مخزن UI Kit و بخش Browser regression در docs/development/BUILD_AND_RELEASE.md همان مخزن استفاده کنید. در وثیقه برای ۳۱ ردیف، دو درخواست با size=25 و page برابر ۰ و ۱ و نمایش ۲۵ و ۶ ردیف را بررسی کنید.

## بررسی تغییر تایپ‌های کتابخانه

ابتدا در UI Kit دستور bun run validate را اجرا کنید تا تایپ‌های خروجی و پروژهٔ نمونهٔ مصرف‌کننده بررسی شوند. در فرانت با bun run uikit:status از فعال بودن لینک و تازه بودن dist مطمئن شوید. سپس bun run uikit:verify را برای بررسی مستقیم تایپ‌های محلی و bun run validate را برای تست‌ها و بیلد prelive اجرا کنید. موفقیت بیلد عادی به‌تنهایی سازگاری برنامه با تایپ‌های محلی را تضمین نمی‌کند.

### بررسی AtlasTable

در وثیقه عرض فرم دسکتاپ حداکثر ۷۲۰ پیکسل است. در عرض ۳۹۰ پیکسل فیلدها باید زیر هم و دکمه‌ها کنار هم باشند. انصراف نباید درخواست ثبت ایجاد کند. در نمونه‌ها ایجاد استاندارد، فرم اختصاصی و ثبت مدیریت‌شده را جدا بررسی کنید. تست‌های BasicInformation.spec.ts و TableExamples.spec.ts و تست atlas-forms.spec.ts در کتابخانه را اجرا کنید.

### بررسی وسط‌چینی Adaptive Form

در نسخهٔ متصل به UI Kit محلی، فرم ایجاد وثیقه، چهار عملیات اطلس در هر چهار چیدمان و فرم مستقل در /dev/adaptive-form را بررسی کنید. در عرض ۱۴۴۰ و ۳۹۰ پیکسل مرکز هر ردیف دکمه‌ها را با مرکز بخش عملیات مقایسه کنید. در فرم مرحله‌ای نشانگر مرحله را هم در نظر بگیرید. در موبایل شکستن ردیف مجاز است و نباید اسکرول افقی ایجاد شود.

## CSS integration regression

`bun run perf:check` checks the HTML-linked CSS for one PerfectScrollbar base and both rails. The check relies on the current vendor's overflow-anchor declaration. Review the marker if upgrading that dependency. The app still registers the plugin. Check sidebar and notification scrolling, hover, keyboard focus, light/dark themes and RTL at desktop and mobile widths. Compare collateral and table examples including pagination and all form modes.

Phase 1 initial gzip CSS was 76,484 → 76,476 bytes with the installed package in prelive. A separate temporary Vite prelive comparison with exact aliases for the local library entry and CSS gave 78,130 → 77,888 bytes. Do not add these savings together. In that experiment startup JS exceeded the 395,000 byte limit both before and after (401,417 → 401,419). The experimental aliases are not part of release configuration. Repeat the packed-package integration check before upgrading the dependency. The normal local link applies to dev and tests only.

## Startup JS and local UI Kit

The startup checker warns at 95% of the applicable JS budget. JS 1 with Bun 1.4.0 measured 401,079 → 377,361 bytes in an isolated prelive comparison with exact aliases to sibling dist. The same source packed and extracted into a temporary consumer measured 377,112 bytes. Initial CSS was 77,888 bytes in both new builds. These are comparison measurements, not fixed test thresholds.

For same-version tests move the installed UI Kit directory out of the temporary consumer before extracting the archive, so hard-linked cache files are never overwritten. Compare the extracted JS to the library dist, run the consumer tests, prelive build, release verification and perf:check. Keep release aliases disabled in the real checkout. A browser smoke test should also cover RTL sidebar scrolling and table requests with the app client.

## Modular CSS acceptance

On Bun 1.4.0 the prelive consumer with the newly packed library went from 77,888 to 74,827 initial CSS gzip bytes. With the old registry version the same application still loads 76,476 bytes. The performance check verifies the core markers and rejects eager optional styles when the installed package exports core.css. Keep optional CSS in lazy features. Check both the current locked dependency and the packed library before an upgrade.

For a visual review compare identical RTL fixtures in light and dark themes. Check AtlasTable headers, actions, pagination, selection, the four Adaptive Form modes including steps, and the sidebar rails. For optional features verify the Chat bounce animation, PDF viewer dark-mode header, and the standalone stepper's mobile actions. Selector checks alone do not measure rendered pixels.

## Startup and route budgets after the runtime split

The normal prelive build still consumes the locked package. Packages exposing `./runtime` use a startup ceiling of 320,000 bytes and a 380,000 byte ceiling for each monitored route. The legacy fallback retains 395,000 and uses 420,000 per route. Initial CSS stays capped at 82,000. Run `bun run perf:check` from the consumer matching the built dist. The scanner follows static JS imports, includes bootstrap and adds FullLayout plus the requested page for each route. It rejects eager optional chunks and an eager highlight theme on the optimized path.

| Bun gzip bytes, same packed consumer setup | Before | After |
| --- | ---: | ---: |
| Startup JS | 377,103 | 288,213 |
| Startup plus layout and Dashboard | 393,259 | 351,951 |
| Startup plus layout and BasicInformation | 394,464 | 353,141 |
| Initial CSS linked in HTML | 74,827 | 73,859 |
| All JS assets | 1,189,698 | 1,149,694 |
| All CSS assets | 80,475 | 79,507 |

These are separate-file compressed sizes. Page totals include startup, exclude later dynamic imports such as charts, Excel, animated loading, fonts and API responses. They do not measure render time, heap or total page traffic. The startup JS file count grew from eight to ten. Compare both bytes and real browser waterfalls before further chunk splitting. Keep the Vuetify group, which measured better on the two route graphs than removing it in the local trial.

## A1–A9 integration checks

Use bun run validate with the link disabled. Repeat in an isolated copy with the built UI Kit archive installed as the sole UI Kit dependency. Check the resolved form-tools entry, the table client injection identity, server sorting, all-page option loading, zero IDs, duplicate submits, stale reads, invalid page totals and retry after a successful write. Exercise all six table examples and the 16 action/layout combinations in Chrome. Use synthetic data for repeatable comparison and avoid production writes.

Prelive gzip bytes on 2026-12-29. Baseline is 330d6b0 with npm 1.13.0. The archive column uses the unpublished working tree. Rows overlap.

| Metric | Baseline | Updated app with npm | Updated app with archive |
|---|---:|---:|---:|
| Startup JS | 288213 | 288178 | 288180 |
| Initial CSS | 73859 | 73787 | 73787 |
| Dashboard with layout | 351951 | 351921 | 351989 |
| Collateral with layout | 353141 | 351985 | 352056 |

The isolated archive build has different release metadata. Treat small byte differences as build variation. No limits were raised.

## Final 1.14.0 integration

Prelive gzip bytes, same application immediately before removing the 1.13.0 workaround versus the pinned 1.14.0 package with the dev link off. Route totals include startup and layout. Never sum them.

| Metric | Before | After |
|---|---:|---:|
| Startup JS | 288210 | 288578 |
| Initial CSS | 73994 | 71719 |
| Dashboard JS | 352125 | 323455 |
| Collateral JS | 352192 | 351607 |

Startup JS grew by 368 bytes. Initial JS plus CSS fell by 1,907 bytes. Table CSS now loads on demand and is excluded from initial CSS. Use bun run validate and inspect scripts/perf-check.mjs for budgets and graph checks. Test the production artifact separately from dev-only sample pages.

Verified with the UI Kit v1.14.0 archive from 1cb7ea5. The dev link was off. On synthetic data, exercise 47 records split across 25 and 22 rows and repeat opening and cancelling the create dialog. The Chrome comparison matched five screenshots exactly. The dark Atlas example differed by at most 2 levels per color channel. The demo dashboard endpoints returned 404 without their upstream, so this comparison covers its fallback state only.

## Browser charts and animation budgets

Keep BaseApexChart lazy and keep its mount guard. Import apexcharts for all browser renderers and vue3-apexcharts/core for the Vue component. The default wrapper also references the SSR renderer. With the chart chunk group this previously put both engines in the browser file. The measured prelive chart fell from 1,804,213 to 903,334 bytes (Bun gzip 514,238 to 258,090). The static dashboard budget excludes this later download.

Run bun run perf:check after prelive. Limits in gzip bytes are 300,000 for charts, 60,000 for lottie_light and 70,000 for player plus animation. The build checks emitted module IDs for SSR and full Lottie. The artifact check also scans for expression engine markers. Do not suppress the bundler diagnostic. Test bar stacking, legend toggling, tooltip, radial values, theme changes and resizing with populated demo data. The 2.0.1 registry build must resolve inputs and shared directly without the 1.14.0 root fallback. Verify that neither the full Lottie eval advisory nor a chart size warning appears in the application build.

## UI Kit CSS and consumer regression baseline

Use two disposable copies of one application snapshot and install the baseline and candidate tarballs separately. Run `bun run validate` in each. Check the installed stylesheet hashes against their respective builds. Leave the main workspace on its installed registry dependency. Production builds ignore development links.

With the light loader already present, initial CSS went from 71,869 to 71,051 gzip bytes. Startup JS went from 295,395 to 295,396, dashboard from 330,947 to 330,941 and collateral from 360,980 to 360,976. Keep the optional table import on routes that use it and keep the shell import in the main stylesheet. Do not mix the full compatibility file with shell CSS.

Use the same data and viewport on both sides. Compare desktop and mobile collateral in all eight styles and both modes. Check pagination and collapsed navigation, then create in continuous mode, filter in accordion mode, edit in tabs and view in stepper mode. Exercise all five date field variants and open the calendar at mobile and desktop widths. The kit's 90% notice concerns the full compatibility file. The packed consumer's 500 kB chunk check runs in the kit repository.

## Customizer and surface CSS verification

With the same application snapshot and two local archives, initial gzip CSS fell from 71,051 to 70,908 bytes. Startup JS changed from 298,096 to 298,089, dashboard from 333,209 to 333,199 and collateral from 363,238 to 363,232. Do not compare these numbers to a different snapshot that includes new routes or settings initialization.

Use isolated browser contexts with matching stored preferences. Set the same content width, field radius, field background, density, font, scale, sidebar state and palette before switching surface and theme. Check all eight surface choices, both modes, the header size preview, the collapsed drawer and the five field variants. Compare desktop and mobile separately. Test the optional PDF viewer with its own stylesheet. Keep the local link off for routine registry development.
