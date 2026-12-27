/**
 * Build-time release support (Node side, used only by vite.config.ts).
 *
 * - `createReleaseInfo` identifies the artifact: version, commit, build time, mode.
 * - `releaseGuard` refuses to emit an unsafe artifact: the selected mode's
 *   configuration is validated exactly as the production app validates it at
 *   startup (demo auth, missing Keycloak settings, invalid URLs, secret-like
 *   VITE_* variables all fail the build), and `release.json` is emitted.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { validateReleaseEnvironment } from '../src/config/schema.ts';

export interface ReleaseInfo {
  readonly version: string;
  readonly commit: string;
  readonly builtAt: string;
  readonly mode: string;
}

function gitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

export function createReleaseInfo(mode: string, env: Readonly<Record<string, string | undefined>>): ReleaseInfo {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
  return Object.freeze({
    version: env.APP_VERSION?.trim() || pkg.version,
    commit: env.CI_COMMIT_SHORT_SHA?.trim() || gitCommit(),
    builtAt: new Date().toISOString(),
    mode
  });
}

/** Only `VITE_*` variables reach the browser bundle; validate exactly those. */
function clientEnvironment(env: Readonly<Record<string, string | undefined>>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith('VITE_')));
}

export function releaseGuard(env: Readonly<Record<string, string | undefined>>, release: ReleaseInfo): Plugin {
  let summary: { appEnv: string; authMode: string } | null = null;
  return {
    name: 'frontend-base:release-guard',
    apply: 'build',
    buildStart() {
      try {
        const config = validateReleaseEnvironment(clientEnvironment(env));
        summary = { appEnv: config.appEnv, authMode: config.authMode };
      } catch (error) {
        this.error(
          `Refusing to build mode "${release.mode}": ${error instanceof Error ? error.message : String(error)}. ` +
            'See docs/development/ENVIRONMENTS.md.'
        );
      }
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'release.json',
        source: `${JSON.stringify({ ...release, ...summary }, null, 2)}\n`
      });
    }
  };
}
