# Loading Conventions

Frontend-Base has exactly **one** global loading mechanism: the blocking loader. It shows the custom Persian Lottie animation centred in the visible viewport over a blurred overlay and blocks all interaction. Everything else uses local loading states.

## When to block the whole screen

| Situation | Use |
| --- | --- |
| An operation the user must not interact around (submitting a transaction, irreversible actions, multi-step server work) | **Blocking loader** |
| Table refresh, pagination, filtering | Table's own loading state (`CustomDataTable` handles it) |
| A button's action | `:loading` on the button |
| A card or section fetching data | Skeleton / `UiAsyncState` / local spinner |
| Form submit | `useFormValidation().isSubmitting` on the submit button; add the blocking loader only if the operation must lock the screen |

## Usage

```ts
import { useBlockingLoader } from '@/loading/blockingLoader';

const { run } = useBlockingLoader();

async function confirmTransfer() {
  const result = await run(() => api.transfers.confirm(id)); // overlay shown while pending
  // ...
}
```

`run()` always releases the loader in `finally` (success, error, cancellation) and returns or re-throws the operation's result. For manual control use `const release = begin()` and call `release()` in a `finally` block; extra calls are ignored.

Never toggle `customizer.SET_LOADING` (UI Kit) in this application, and never add another overlay.

## Theme and legibility

App.vue passes the active Customizer theme and font into AppBlockingLoader. The overlay is teleported to body, outside the themed v-app and the inert application root. Keep the matching Vuetify theme class on the overlay. The label uses the opaque surface and on-surface pair. The backdrop uses 70% surface with a 5px blur, or 90% surface when blur is unavailable. The fallback ring uses on-surface and primary.

On /components, trigger the loader in light and dark modes. Check that the overlay and v-app theme classes match, the text is legible over the table, and the application becomes interactive after dismissal. Verify the animation is reused when switching themes.

## Behaviour guarantees

- **Concurrent operations** share one overlay; it hides after the last one finishes (reference counted).
- **No flash**: operations shorter than 150 ms never show it. **No flicker**: once shown it stays at least 400 ms (`BLOCKING_LOADER_TIMING`).
- **Interaction blocked**: the overlay covers the viewport (`100dvh`, above Vuetify dialogs: `--app-z-blocking-loader`, default 3000) and `#app` is made `inert` + `aria-busy` while visible, so keyboard focus cannot reach the page.
- **Accessibility**: `role="status"` with the Persian label `messages.common.loading`; reduced-motion users see a static frame of the animation.
- **Fallback**: if the animation chunk cannot be downloaded, a minimal CSS indicator and the label are shown.
- `reset()` exists for emergencies (e.g. session end); normal code never needs it.

## Performance design

| Measure (prelive build, gzip) | Before | After |
| --- | --- | --- |
| Startup payload (entry + preloads + CSS) | 1,384 KB | 878 KB |
| Lottie runtime in startup bundle | full `lottie-web` (≈117 KB, includes `eval`) | none |
| Loader chunk (lazy) | — | `lottie_light` 47 KB + animation 5.5 KB |
| `charts` chunk preloaded on every page | yes (558 KB) | no (loaded only with charts) |

- The animation (`src/assets/animations/persian.json`: 1 layer, no images, no expressions) is rendered by lottie-web's official **`lottie_light`** build (SVG only, no expression engine, no `eval`) with identical output.
- Runtime and animation are two lazy imports, **requested during browser idle time** after the app mounts, so the first blocking operation shows the animation immediately.
- One animation instance is created on first use and paused while hidden; it is destroyed on unmount.

## Files

| File | Role |
| --- | --- |
| `src/loading/blockingLoader.ts` | Store + `useBlockingLoader()` |
| `src/loading/loaderAnimation.ts` | Lazy `lottie_light` + animation loading, idle prefetch |
| `src/components/loading/AppBlockingLoader.vue` | The overlay (mounted once in `App.vue`) |
| `src/assets/animations/persian.json` | The custom animation (unchanged copy of `public/persian.json`) |

`public/persian.json` remains because the UI Kit `Loading` component defaults to that URL.

The app depends directly on lottie-web 5.12.2 and imports only the SVG light player. Keep persian.json free of expressions. UI Kit 2.0.1 uses lazy lottie_light for its optional Loading overlay. A custom loadPlayer factory is available for advanced assets that require expressions. Keep AppBlockingLoader mounted once and keep using the app's local JSON and idle prefetch. Do not mount a second overlay or inject the full player for this asset. A loader smoke test should show movement, a static frame with reduced motion, and the same accessible label under a script policy without unsafe-eval.

For a production comparison install the local tarball only in a disposable copy of the app. Run the same prelive validation with the registry package and the candidate. The SVG player measured 47,361 gzip bytes and the loader including animation measured 52,754 gzip bytes in both builds. A reduction in the kit consumer fixture does not reduce this already-light app loader.

The blocking loader uses the theme foreground for the black SVG paths of the Persian logo. Copper paths keep their original fill. When replacing the animation or upgrading Lottie, verify the rendered path fill attributes in Chrome. Switch light and dark while the overlay is visible and check that the same SVG keeps playing. Also check the static frame with reduced motion.
