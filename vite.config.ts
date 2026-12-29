import { checkSharedModules, sharedDependencies } from './build/sharedDependencies.ts';
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite';
import { dashboardDev } from './build/dashboardDev.ts';
import vue from '@vitejs/plugin-vue';
import vuetify from 'vite-plugin-vuetify';
import path from 'node:path';
import { createReleaseInfo, releaseGuard } from './build/release.ts';
import { resolveUiKitLink, uiKitCssAliases, uiKitRuntimeAliases } from './build/uiKitLink.ts';

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  // Load env file based on `mode` in the current working directory
  // (`.env`, `.env.<mode>`, `.env.<mode>.local`, then process env — see docs/development/ENVIRONMENTS.md).
  const env = loadEnv(mode, process.cwd(), '');
  const release = createReleaseInfo(mode, env);
  // Machine-local UI Kit link: dev server only, never builds/CI (docs/development/UI_KIT_LOCAL_LINK.md).
  const uiKitLink = resolveUiKitLink({ projectRoot: import.meta.dirname, command });
  if (uiKitLink) {
    // Intentional terminal notice: a developer must always see that a local UI Kit is in use.
    // eslint-disable-next-line no-console
    console.info(`\n  ⚠ UI Kit: LOCAL link → ${uiKitLink.root}/dist (run "bun run uikit:unlink" to use the registry package)\n`);
  }

  return {
    define: {
      __APP_RELEASE__: JSON.stringify(release)
    },
    plugins: [
      // Fails `vite build` for an unsafe/invalid mode configuration and emits dist/release.json.
      releaseGuard(env, release),
      {
        name: 'check-shared-dependencies',
        apply: 'build',
        generateBundle(_, bundle) {
          checkSharedModules(Object.values(bundle).flatMap((file) => (file.type === 'chunk' ? file.moduleIds : [])));
        }
      },
      {
        name: 'demo-dashboard',
        apply: 'serve',
        configureServer(server) {
          const charts = dashboardDev(mode, env);
          if (charts) server.middlewares.use(charts);
        }
      },
      vue({
        template: {
          compilerOptions: {
            isCustomElement: (tag: string) => ['v-list-recognize-title'].includes(tag)
          }
        }
      }),
      vuetify({
        autoImport: true
      })
    ],
    resolve: {
      // A locally linked UI Kit must share these runtime singletons with the
      // consumer; otherwise Pinia sees a different active instance at startup.
      dedupe: sharedDependencies,
      alias: [
        ...uiKitRuntimeAliases(uiKitLink),
        ...uiKitCssAliases(uiKitLink),
        ...(uiKitLink?.aliases ?? []),
        { find: '@', replacement: path.resolve(import.meta.dirname, './src') },
        // SheetJS (xlsx) references these Node builtins but never uses them in the
        // browser. Shim them to an empty module to silence Vite's
        // "Module … has been externalized for browser compatibility" warnings.
        { find: 'stream', replacement: path.resolve(import.meta.dirname, './src/shims/empty.ts') },
        { find: 'fs', replacement: path.resolve(import.meta.dirname, './src/shims/empty.ts') }
      ]
    },
    build: {
      chunkSizeWarningLimit: 1024, // 1 MB (option is in kB). Restores the diagnostic so a
      // future >1 MB chunk is flagged; no current chunk exceeds this, so no new noise.
      // Skip gzip-size reporting of every emitted chunk: it does not affect the
      // produced bundles (output is byte-identical) and noticeably speeds up the build.
      reportCompressedSize: false,
      rollupOptions: {
        // Silence known third-party Rolldown advisories while preserving all
        // correctness checks. The direct-`eval` check stays ON. It currently reports
        // lottie-web's full build, which is still in the module graph because the
        // UI Kit bundle imports it for its own Loading component; tree-shaking drops
        // it from the output (verified: no emitted chunk contains `eval`). The real fix
        // is in UI Kit (tracked as A10); keep this visible until then.
        checks: {
          largeBarrelModules: false,
          pluginTimings: false
        },
        // @amirjalili1374/ui-kit and our own code both import from the @tabler/icons-vue
        // barrel, whose ESM entry has an `import * as index` line that Rolldown does not
        // prune — pulling the entire ~5000-icon library (~2 MB). Declaring this one
        // package side-effect-free (scoped to it only; every other module keeps default
        // behavior, so CSS/polyfill side effects are untouched) lets tree-shaking keep
        // only the icons actually used, matching the Vite 5 output size. No source changes.
        // The same reasoning applies to vue3-lottie and the FULL lottie-web build: the
        // UI Kit bundle imports them for its own (unused here) Loading component.
        // Marking them side-effect-free lets Rolldown drop that unused import, which
        // also removes lottie-web's direct `eval`. The app loader uses lottie_light
        // through a dynamic import (src/loading/loaderAnimation.ts), unaffected by this.
        treeshake: {
          moduleSideEffects: (id: string) =>
            !id.includes('@tabler/icons-vue') &&
            !/[\\/]vue3-lottie[\\/]/.test(id) &&
            !/[\\/]lottie-web[\\/]build[\\/]player[\\/]lottie\.js$/.test(id)
        },
        output: {
          // Explicit, prioritised vendor groups. With `manualChunks`, Rolldown pulled
          // the dependencies of vue3-apexcharts (the Vue runtime) into `charts`, so the
          // 1.9 MB charts chunk was preloaded on every page. Priorities make Vue/Pinia/
          // router land in `vendor` first, and `charts` contains only ApexCharts.
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              { name: 'vendor', test: /[\\/]node_modules[\\/](vue|vue-router|pinia|@vue|vue-demi)[\\/]/, priority: 30 },
              { name: 'vuetify', test: /[\\/]node_modules[\\/]vuetify[\\/]/, priority: 20 },
              { name: 'charts', test: /[\\/]node_modules[\\/](apexcharts|vue3-apexcharts)[\\/]/, priority: 10 }
            ]
          },
          // Use Vite's native Oxc minifier. It preserves the previous production
          // stripping policy without Terser's JavaScript dependency and shortens builds.
          minify: {
            compress: {
              dropConsole: env.VITE_DEBUG !== 'true',
              dropDebugger: env.VITE_DEBUG !== 'true'
            },
            mangle: true
          }
        }
      },
      minify: 'oxc'
    },
    optimizeDeps: {
      exclude: ['vuetify', '@amirjalili1374/ui-kit'],
      // The UI Kit stays unbundled so it shares Vue/Pinia/Vuetify singletons,
      // but highlight.js is CommonJS and must be converted by Vite for dev.
      include: [
        // UMD packages reached only through the (excluded) UI Kit or a dynamic import:
        // they must be pre-bundled or the dev server serves them without an ES default export.
        'vue3-lottie',
        'lottie-web',
        'lottie-web/build/player/lottie_light',
        'highlight.js/lib/core',
        'highlight.js/lib/languages/bash',
        'highlight.js/lib/languages/c',
        'highlight.js/lib/languages/cpp',
        'highlight.js/lib/languages/css',
        'highlight.js/lib/languages/csharp',
        'highlight.js/lib/languages/dockerfile',
        'highlight.js/lib/languages/go',
        'highlight.js/lib/languages/java',
        'highlight.js/lib/languages/javascript',
        'highlight.js/lib/languages/json',
        'highlight.js/lib/languages/kotlin',
        'highlight.js/lib/languages/php',
        'highlight.js/lib/languages/powershell',
        'highlight.js/lib/languages/python',
        'highlight.js/lib/languages/rust',
        'highlight.js/lib/languages/sql',
        'highlight.js/lib/languages/typescript',
        'highlight.js/lib/languages/xml',
        'highlight.js/lib/languages/yaml'
      ],
      entries: ['./src/**/*.vue']
    },
    server: {
      // A linked UI Kit lives outside this workspace: allow its dist (fonts and other
      // CSS url() assets) in addition to Vite's default root. Unchanged without a link.
      ...(uiKitLink ? { fs: { allow: [searchForWorkspaceRoot(process.cwd()), uiKitLink.root] } } : {}),
      host: true, // Allow external connections (same as --host)
      port: parseInt(env.VITE_PORT) || 5050, // Use env port or fallback to 5050
      headers: {
        'Cross-Origin-Embedder-Policy': 'unsafe-none',
        'Cross-Origin-Opener-Policy': 'unsafe-none'
      }
    },
    // Dynamic base URL based on environment
    base: env.VITE_BASE_URL || '/'
  };
});
