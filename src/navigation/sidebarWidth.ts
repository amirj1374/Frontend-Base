/**
 * Adaptive sidebar width: the drawer widens with the deepest expanded navigation level and shrinks back
 * when groups collapse. The width per level is a design guideline; the viewport cap always wins.
 *
 * - Desktop (>= 1280px, the drawer pushes the content): at most 30% of the viewport.
 * - Tablet (600–1279px, overlay drawer): at most 60% of the viewport, so the page stays visible behind it.
 * - Mobile (< 600px, overlay drawer): at most 90% of the viewport.
 */
export const SIDEBAR_WIDTH_BY_DEPTH = [280, 320, 360, 400, 440] as const;
export const DESKTOP_SIDEBAR_BREAKPOINT = 1280;
export const SHELL_FRAME_GAP = 20;

// The frame occupies space outside the rail's 78px logo and icon column.
export function sidebarRailWidth(surface: string, viewportWidth: number) {
  const framed = viewportWidth >= DESKTOP_SIDEBAR_BREAKPOINT && (surface === 'rounded' || surface === 'glass');
  return 78 + (framed ? SHELL_FRAME_GAP : 0);
}

/** @param depth deepest visible level, 0 = modules only (AppNavPanel `depth-change`). */
export function adaptiveSidebarWidth(depth: number, viewportWidth: number, surface?: string): number {
  const level = Math.min(Math.max(Math.floor(depth), 0), SIDEBAR_WIDTH_BY_DEPTH.length - 1);
  const fraction = viewportWidth >= DESKTOP_SIDEBAR_BREAKPOINT ? 0.3 : viewportWidth >= 600 ? 0.6 : 0.9;
  // Keep the mobile overlay and the old two-argument API unchanged.
  const inset = !surface || viewportWidth < DESKTOP_SIDEBAR_BREAKPOINT ? 0 : surface === 'precision' ? 88 : 48;
  const target = Math.max(232, SIDEBAR_WIDTH_BY_DEPTH[level] - inset);
  return Math.min(target, Math.floor(viewportWidth * fraction));
}
