import { sharedDependencies } from './build/sharedDependencies.ts';
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import vuetify from 'vite-plugin-vuetify';
import { resolveUiKitLink, uiKitCssAliases, uiKitRuntimeAliases } from './build/uiKitLink.ts';

// Same machine-local UI Kit link as the dev server (never in CI); see docs/development/UI_KIT_LOCAL_LINK.md.
const uiKitLink = resolveUiKitLink({ projectRoot: import.meta.dirname, command: 'serve' });

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true })],
  resolve: {
    dedupe: sharedDependencies,
    alias: [
      ...uiKitRuntimeAliases(uiKitLink),
      ...uiKitCssAliases(uiKitLink),
      ...(uiKitLink?.aliases ?? []),
      { find: '@', replacement: path.resolve(import.meta.dirname, './src') }
    ]
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    // The UI Kit entry imports CSS (incl. highlight.js styles); inline it so Vite processes the CSS.
    server: { deps: { inline: ['vuetify', '@amirjalili1374/ui-kit', /highlight\.js/] } },
    include: ['src/**/*.{test,spec}.{ts,js}']
  }
});
