/**
 * Identification of the running artifact, injected at build time by
 * vite.config.ts (`__APP_RELEASE__`) and also written to `dist/release.json`.
 * Use it in diagnostics and error reports; it contains no secrets.
 */
export interface AppRelease {
  readonly version: string;
  readonly commit: string;
  readonly builtAt: string;
  readonly mode: string;
}

const UNKNOWN_RELEASE: AppRelease = Object.freeze({ version: '0.0.0-dev', commit: 'unknown', builtAt: '', mode: 'unknown' });

export const appRelease: AppRelease = Object.freeze(
  typeof __APP_RELEASE__ !== 'undefined' ? { ...UNKNOWN_RELEASE, ...__APP_RELEASE__ } : UNKNOWN_RELEASE
);
