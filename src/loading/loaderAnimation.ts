import type { AnimationItem } from 'lottie-web';

/**
 * Lazy access to the custom loader animation.
 *
 * - Uses lottie-web's official `lottie_light` build (SVG renderer only, no
 *   expression engine, no `eval`). The animation has no expressions or images,
 *   so it renders identically to the full build at ~74 KB gzip instead of ~117 KB.
 * - The runtime and the animation JSON live in ONE lazy chunk that is not part
 *   of the startup bundle; `preloadLoaderAnimation()` warms it during idle time
 *   so the first blocking operation shows the animation immediately.
 */
type LoaderModules = {
  lottie: typeof import('lottie-web/build/player/lottie_light').default;
  animationData: object;
};

let modules: Promise<LoaderModules> | null = null;

export function preloadLoaderAnimation(): Promise<LoaderModules> {
  if (!modules) {
    modules = Promise.all([import('lottie-web/build/player/lottie_light'), import('@/assets/animations/persian.json')]).then(
      ([lottie, animation]) => ({ lottie: lottie.default, animationData: animation.default })
    );
    // A failed download must not be cached forever; the next call retries.
    modules.catch(() => {
      modules = null;
    });
  }
  return modules;
}

/** Creates the single animation instance inside `container` (looping, not autoplaying). */
export async function createLoaderAnimation(container: HTMLElement): Promise<AnimationItem> {
  const { lottie, animationData } = await preloadLoaderAnimation();
  return lottie.loadAnimation({
    container,
    renderer: 'svg',
    loop: true,
    autoplay: false,
    animationData,
    rendererSettings: { preserveAspectRatio: 'xMidYMid meet' }
  });
}

/** Schedules a preload when the browser is idle (falls back to a short timeout). */
export function scheduleLoaderPreload(schedule: (task: () => void) => void = defaultSchedule): void {
  schedule(() => {
    void preloadLoaderAnimation().catch(() => undefined);
  });
}

function defaultSchedule(task: () => void): void {
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    window.requestIdleCallback(task, { timeout: 3000 });
  } else {
    setTimeout(task, 1500);
  }
}
