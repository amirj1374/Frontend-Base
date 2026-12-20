/**
 * Verifies a built release artifact before it is published.
 *
 * Usage: bun scripts/verify-release-artifact.mjs <expected-mode> [distDir]
 *
 * Fails (exit 1) when:
 * - dist/index.html or dist/release.json is missing,
 * - the artifact was built for a different mode than expected,
 * - authentication is not Keycloak,
 * - the emitted JavaScript still contains the demo identity or direct `eval`,
 * - source maps are present (they would expose source code).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [expectedMode, distArgument = 'dist'] = process.argv.slice(2);
const dist = resolve(distArgument);
const failures = [];

if (!expectedMode) {
  console.error('Usage: bun scripts/verify-release-artifact.mjs <expected-mode> [distDir]');
  process.exit(1);
}

function files(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

if (!existsSync(join(dist, 'index.html'))) failures.push('index.html is missing');

const releasePath = join(dist, 'release.json');
let release = null;
if (!existsSync(releasePath)) {
  failures.push('release.json is missing (was the build produced by vite.config.ts with the release guard?)');
} else {
  release = JSON.parse(readFileSync(releasePath, 'utf8'));
  if (release.mode !== expectedMode) failures.push(`built for mode "${release.mode}", expected "${expectedMode}"`);
  if (release.authMode !== 'keycloak') failures.push(`authentication mode is "${release.authMode}", expected "keycloak"`);
  for (const field of ['version', 'commit', 'builtAt']) {
    if (!release[field]) failures.push(`release.json is missing "${field}"`);
  }
}

if (existsSync(dist)) {
  const all = files(dist);
  const scripts = all.filter((path) => path.endsWith('.js'));
  for (const path of scripts) {
    const source = readFileSync(path, 'utf8');
    if (source.includes('Demo User') || source.includes('demo-user')) failures.push(`demo identity found in ${path}`);
    if (/[^\w$.]eval\(/.test(source)) failures.push(`direct eval found in ${path}`);
  }
  const maps = all.filter((path) => path.endsWith('.map'));
  if (maps.length) failures.push(`source maps must not be published: ${maps.length} file(s)`);
}

if (failures.length) {
  console.error(`Release artifact verification FAILED (${dist}):\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}

console.log(
  `Release artifact verified: mode=${release.mode} version=${release.version} commit=${release.commit} builtAt=${release.builtAt}`
);
