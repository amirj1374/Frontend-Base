import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { CustomizerInitializer } from './CustomizerInitializer';
import { palettes } from './palettes';

function setup() {
  const store = useCustomizerStore(createPinia());
  store.SET_FONT('test-font');
  store.SET_TEXT_SCALE(110);
  store.SET_DIRECTION('ltr');
  const random = vi.fn(() => 0.999);
  const initializer = new CustomizerInitializer(store, random);
  return { store, initializer, random, controller: new AbortController() };
}

describe('CustomizerInitializer', () => {
  it.each([undefined, null, '', '{', '{}', 'null', [], { version: 1 }, { unrelated: true }])(
    'handles missing settings %j',
    async (customizer) => {
      const { store, initializer, controller } = setup();
      await initializer.load(controller.signal, async () => ({ data: { customizer } }));
      expect(store.$state).toMatchObject({
        fontTheme: 'test-font',
        textScale: 110,
        direction: 'ltr',
        language: 'fa',
        actTheme: palettes.at(-1)![1].name,
        themeMode: 'dark',
        surfaceStyle: 'glass',
        menuOrientation: 'horizontal',
        textFieldBorderRadius: 24,
        formPresentation: 'stepper'
      });
    }
  );

  it.each([true, false])('uses server settings without randomizing (JSON=%s)', async (json) => {
    const { store, initializer, random, controller } = setup();
    const settings = { surfaceStyle: 'minimal', compactHeader: false };
    await initializer.load(controller.signal, async () => ({ data: { customizer: json ? JSON.stringify(settings) : settings } }));
    expect(store.$state).toMatchObject(settings);
    expect(random).not.toHaveBeenCalled();
  });

  it('uses a light palette in demo and on request failure with a zero draw', async () => {
    const { store, initializer, controller, random } = setup();
    random.mockReturnValue(0);
    await initializer.load(controller.signal);
    expect(store.actTheme).toBe(palettes[0][0].name);
    store.SET_THEME('other');
    await initializer.load(controller.signal, () => Promise.reject(new Error('offline')));
    expect(store.actTheme).toBe(palettes[0][0].name);
    expect(store.themeMode).toBe('light');
  });

  it.each(['logout', 'edit'])('ignores a late response after %s', async (action) => {
    const { store, initializer, controller } = setup();
    const pending = initializer.load(controller.signal, async () => ({ data: { customizer: { textScale: 95 } } }));
    if (action === 'logout') controller.abort();
    else store.SET_SURFACE_STYLE('minimal');
    await pending;
    expect(store.textScale).toBe(110);
  });
});
