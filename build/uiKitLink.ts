import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Alias } from 'vite';

/**
 * Machine-local UI Kit link (development only).
 *
 * When `ui-kit-link.local.json` (git-ignored) exists, the DEV SERVER resolves
 * `@amirjalili1374/ui-kit` to the local UI Kit repository's built `dist/`
 * instead of the registry package in node_modules. UI Kit's `bun run dev:link`
 * rebuilds that `dist/` on every change, and Vite reloads the page.
 *
 * Never applied to `vite build` or in CI, so release artifacts always use the
 * registry version pinned in package.json / bun.lock.
 * Managed by `bun run uikit:link` / `uikit:unlink` / `uikit:status` (scripts/ui-kit-link.mjs).
 */
export const UI_KIT_LINK_FILE = 'ui-kit-link.local.json';
const PACKAGE = '@amirjalili1374/ui-kit';

export interface UiKitLink {
  /** Absolute path of the local UI Kit repository. */
  root: string;
  aliases: Alias[];
}

interface ResolveOptions {
  projectRoot: string;
  command: 'serve' | 'build';
  env?: NodeJS.ProcessEnv;
}

export function resolveUiKitLink({ projectRoot, command, env = process.env }: ResolveOptions): UiKitLink | null {
  if (command !== 'serve' || env.CI || env.UI_KIT_LINK === '0') return null;

  const file = path.join(projectRoot, UI_KIT_LINK_FILE);
  if (!existsSync(file)) return null;

  let configured: unknown;
  try {
    configured = (JSON.parse(readFileSync(file, 'utf8')) as { path?: unknown }).path;
  } catch {
    throw new Error(`[ui-kit-link] ${UI_KIT_LINK_FILE} is not valid JSON. Run "bun run uikit:unlink" or fix the file.`);
  }
  if (typeof configured !== 'string' || configured.trim() === '') {
    throw new Error(`[ui-kit-link] ${UI_KIT_LINK_FILE} must contain {"path": "<UI Kit repository>"}.`);
  }

  const root = path.resolve(projectRoot, configured);
  const entry = path.join(root, 'dist', 'ui-kit.es.js');
  const style = path.join(root, 'dist', 'style.css');
  if (!existsSync(entry) || !existsSync(style)) {
    throw new Error(
      `[ui-kit-link] ${entry} not found. In the UI Kit repository run "bun run dev:link" (or "bun run build:lib"), ` +
        'or disable the link with "bun run uikit:unlink".'
    );
  }

  return {
    root,
    aliases: [
      // Exact matches only, so other specifiers are never redirected.
      { find: new RegExp(`^${PACKAGE}/dist/style\\.css$`), replacement: style },
      { find: new RegExp(`^${PACKAGE}$`), replacement: entry }
    ]
  };
}

// The installed 1.12.0 predates core.css. Keep the compatibility import at the
// same position in the Sass entry, and never reach into a sibling repo for releases.
export function uiKitCssAliases(link: UiKitLink | null): Alias[] {
  const find = /^@amirjalili1374\/ui-kit\/core\.css$/;
  if (link) {
    const dist = path.join(link.root, 'dist');
    const core = path.join(dist, 'core.css');
    return [
      { find, replacement: existsSync(core) ? core : path.join(dist, 'style.css') },
      { find: /^@amirjalili1374\/ui-kit\/styles\/(chat|pdf-viewer|stepper)\.css$/, replacement: path.join(dist, 'styles', '$1.css') }
    ];
  }
  const resolve = createRequire(import.meta.url).resolve;
  try {
    resolve(PACKAGE + '/core.css');
    return [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
    return [{ find, replacement: resolve(PACKAGE + '/dist/style.css') }];
  }
}

// Keep optional feature modules out of the initial graph. Old packages use the
// typed source fallback at src/app/uiKitRuntime.ts.
export function uiKitRuntimeAliases(link: UiKitLink | null): Alias[] {
  const find = /^@\/app\/uiKitRuntime$/;
  if (link) {
    const file = path.join(link.root, 'dist', 'runtime.es.js');
    if (!existsSync(file)) return [];
    return [
      { find, replacement: file },
      { find: /^@amirjalili1374\/ui-kit\/(runtime|chat|pdf-viewer|stepper|utils)$/, replacement: path.join(link.root, 'dist', '$1.es.js') }
    ];
  }
  try {
    const entry = import.meta.resolve(PACKAGE + '/runtime');
    return [{ find, replacement: fileURLToPath(entry) }];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
    return [];
  }
}
