import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Alias } from 'vite';

/**
 * Machine-local UI Kit link (development only).
 *
 * When `ui-kit-link.local.json` (git-ignored) exists, the DEV SERVER resolves
 * `@amirjalili1374/ui-kit` to the local UI Kit repository's built `dist/`
 * instead of the installed package in node_modules. UI Kit's `bun run dev:link`
 * rebuilds that `dist/` on every change, and Vite reloads the page.
 *
 * Never applied to `vite build` or in CI, so release artifacts always use the
 * version pinned in package.json / bun.lock.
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
  const missing = [
    entry,
    style,
    path.join(root, 'dist', 'shell.css'),
    path.join(root, 'dist', 'styles', 'table.css'),
    path.join(root, 'dist', 'runtime.es.js')
  ].find((file) => !existsSync(file));
  if (missing) {
    throw new Error(
      `[ui-kit-link] ${missing} not found. In the UI Kit repository run "bun run dev:link" (or "bun run build:lib"), ` +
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

export function uiKitCssAliases(link: UiKitLink | null): Alias[] {
  if (!link) return [];
  const dist = path.join(link.root, 'dist');
  return [
    { find: /^@amirjalili1374\/ui-kit\/shell\.css$/, replacement: path.join(dist, 'shell.css') },
    { find: /^@amirjalili1374\/ui-kit\/styles\/(table|chat|pdf-viewer|stepper)\.css$/, replacement: path.join(dist, 'styles', '$1.css') }
  ];
}

export function uiKitRuntimeAliases(link: UiKitLink | null): Alias[] {
  if (!link) return [];
  return [
    {
      find: /^@amirjalili1374\/ui-kit\/(inputs|shared|loading|layout|table|forms|runtime|chat|pdf-viewer|stepper|utils|form-tools)$/,
      replacement: path.join(link.root, 'dist', '$1.es.js')
    }
  ];
}
