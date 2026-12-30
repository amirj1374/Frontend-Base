import { describe, expect, it } from 'vitest';
import { checkSharedModules, sharedDependencies } from '../../build/sharedDependencies';

describe('shared UI Kit modules', () => {
  it('resolves both direct dependencies from the app', () => {
    expect(sharedDependencies).toEqual(expect.arrayContaining(['axios', 'vue3-perfect-scrollbar']));
  });

  it.each(['axios', 'vue3-perfect-scrollbar', 'perfect-scrollbar'])('detects two physical copies of %s', (name) => {
    const app = 'C:/app/node_modules/' + name + '/index.js';
    const linked = 'C:\\kit\\node_modules\\' + name + '\\index.js';
    expect(() => checkSharedModules([app, linked])).toThrow('Duplicate ' + name);
    expect(() => checkSharedModules([app, app.replace('index.js', 'lib/util.js'), app + '?v=2', '\0' + linked])).not.toThrow();
  });

  it.each(['apexcharts/dist/apexcharts.ssr.esm.js', 'vue3-lottie/dist/index.js', 'lottie-web/build/player/lottie.js'])(
    'rejects emitted optional runtime %s',
    (file) => {
      expect(() => checkSharedModules(['app/node_modules/' + file + '?import'])).toThrow('runtime in browser bundle');
    }
  );

  it('allows the client and the light SVG player', () => {
    expect(() =>
      checkSharedModules(['apexcharts/dist/core.esm.js', '/node_modules/lottie-web/build/player/lottie_light.js'])
    ).not.toThrow();
  });

  it('distinguishes nested copies from similarly named packages', () => {
    const app = '/app/node_modules/axios/index.js';
    expect(() => checkSharedModules([app, '/kit/node_modules/axios-mock-adapter/index.js'])).not.toThrow();
    expect(() => checkSharedModules([app, '/app/node_modules/ui-kit/node_modules/axios/index.js'])).toThrow('Duplicate axios');
  });
});
