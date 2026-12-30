/**
 * Machine-local UI Kit link for development (see docs/development/UI_KIT_LOCAL_LINK.md).
 *
 *   bun run uikit:link [path]   enable  (default path: ../UI-kit)
 *   bun run uikit:status        show whether the link is active and dist freshness
 *   bun run uikit:verify        link checks + typecheck Frontend-Base against the local UI Kit types
 *   bun run uikit:unlink        disable (installed package from node_modules is used again)
 *
 * Writes only git-ignored files: ui-kit-link.local.json and tsconfig.ui-kit-link.local.json.
 * Never touches package.json, bun.lock or node_modules.
 */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const LINK_FILE = path.join(root, 'ui-kit-link.local.json');
const TSCONFIG_FILE = path.join(root, 'tsconfig.ui-kit-link.local.json');
const PACKAGE = '@amirjalili1374/ui-kit';
const SINGLETONS = ['vue', 'vuetify', 'pinia', 'vue-router'];

const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exit(1);
};

function readLink() {
  if (!existsSync(LINK_FILE)) return null;
  const { path: configured } = JSON.parse(readFileSync(LINK_FILE, 'utf8'));
  return path.resolve(root, configured);
}

function newestMtime(directory) {
  let newest = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? newestMtime(full) : statSync(full).mtimeMs);
  }
  return newest;
}

function checkUiKit(uiKit) {
  const pkgPath = path.join(uiKit, 'package.json');
  if (!existsSync(pkgPath)) fail(`${uiKit} is not a UI Kit repository (package.json missing).`);
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  if (pkg.name !== PACKAGE) fail(`${uiKit} contains "${pkg.name}", expected "${PACKAGE}".`);
  for (const file of [
    'dist/ui-kit.es.js',
    'dist/style.css',
    'dist/runtime.es.js',
    'dist/shell.css',
    'dist/styles/table.css',
    'dist/table.es.js',
    'dist/forms.es.js',
    'dist/layout.es.js',
    'dist/form-tools.es.js',
    'dist/inputs.es.js',
    'dist/shared.es.js',
    'dist/loading.es.js',
    'dist/index.d.ts'
  ]) {
    if (!existsSync(path.join(uiKit, file))) fail(`${file} missing in ${uiKit}. Run "bun run build:lib" or "bun run dev:link" there.`);
  }
  return pkg;
}

function writeTsconfig(uiKit) {
  const rel = (target) => path.relative(root, target).split(path.sep).join('/');
  const config = {
    extends: './tsconfig.json',
    compilerOptions: {
      // Local UI Kit types; the Vue ecosystem singletons stay pinned to this project's copies.
      paths: {
        '@/*': ['./src/*'],
        [PACKAGE]: [rel(path.join(uiKit, 'dist/index.d.ts'))],
        ...Object.fromEntries(
          ['inputs', 'shared', 'loading', 'layout', 'table', 'forms', 'form-tools', 'runtime', 'chat', 'pdf-viewer', 'stepper', 'utils']
            .filter((name) => existsSync(path.join(uiKit, 'dist', name + '.d.ts')))
            .map((name) => [PACKAGE + '/' + name, [rel(path.join(uiKit, 'dist', name + '.d.ts'))]])
        ),
        ...Object.fromEntries(SINGLETONS.map((name) => [name, [`./node_modules/${name}`]]))
      }
    }
  };
  writeFileSync(TSCONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`);
}

function status() {
  const uiKit = readLink();
  const installed = JSON.parse(readFileSync(path.join(root, 'node_modules', PACKAGE, 'package.json'), 'utf8')).version;
  if (!uiKit) {
    console.log(`UI Kit link: OFF → installed package ${PACKAGE}@${installed} (node_modules)`);
    return;
  }
  const pkg = checkUiKit(uiKit);
  const dist = newestMtime(path.join(uiKit, 'dist'));
  const src = newestMtime(path.join(uiKit, 'src'));
  console.log(`UI Kit link: ON → ${uiKit} (local ${pkg.version}; installed ${installed} stays in package.json/bun.lock)`);
  console.log(src > dist ? '⚠ dist is older than src: run "bun run dev:link" in UI Kit.' : '✓ dist is up to date with src.');
}

function verify() {
  const uiKit = readLink();
  if (!uiKit) fail('Link is OFF. Run "bun run uikit:link" first.');
  checkUiKit(uiKit);
  writeTsconfig(uiKit);

  // Singletons must resolve to this project's node_modules (Vite enforces it with resolve.dedupe).
  const require = createRequire(path.join(root, 'package.json'));
  for (const name of SINGLETONS) {
    const resolved = path.dirname(require.resolve(`${name}/package.json`));
    if (!resolved.startsWith(path.join(root, 'node_modules'))) fail(`${name} resolves outside Frontend-Base: ${resolved}`);
    console.log(`✓ ${name} → ${path.relative(root, resolved)}`);
  }

  console.log('Typechecking Frontend-Base against the local UI Kit declarations…');
  const result = spawnSync('bunx', ['vue-tsc', '--noEmit', '-p', TSCONFIG_FILE], { stdio: 'inherit', shell: true });
  if (result.status !== 0) fail('Typecheck against the local UI Kit failed.');
  console.log('✓ Frontend-Base typechecks against the local UI Kit.');
}

const [command = 'status', argument] = process.argv.slice(2);
switch (command) {
  case 'link': {
    const uiKit = path.resolve(root, argument ?? '../UI-kit');
    const pkg = checkUiKit(uiKit);
    writeFileSync(LINK_FILE, `${JSON.stringify({ path: path.relative(root, uiKit).split(path.sep).join('/') }, null, 2)}\n`);
    writeTsconfig(uiKit);
    console.log(`✓ UI Kit link ON → ${uiKit} (${pkg.version}). Restart "bun run dev" to apply.`);
    console.log('  Keep "bun run dev:link" running in the UI Kit repository to rebuild on change.');
    break;
  }
  case 'unlink':
    rmSync(LINK_FILE, { force: true });
    rmSync(TSCONFIG_FILE, { force: true });
    console.log('✓ UI Kit link OFF. Restart "bun run dev"; the installed package in node_modules is used again.');
    break;
  case 'status':
    status();
    break;
  case 'verify':
    verify();
    break;
  default:
    fail(`Unknown command "${command}". Use link | unlink | status | verify.`);
}
