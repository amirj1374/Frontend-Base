import type { CustomizerPreferences } from '@amirjalili1374/ui-kit';
import type { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { palettes } from './palettes';

type Store = ReturnType<typeof useCustomizerStore>;
type ReadUser = () => Promise<{ data: { customizer?: unknown } }>;

const preferenceKeys = [
  'actTheme',
  'themeMode',
  'fontTheme',
  'textScale',
  'direction',
  'layoutType',
  'surfaceStyle',
  'menuOrientation',
  'contentWidth',
  'compactHeader',
  'inputBg',
  'textFieldBorderRadius',
  'textFieldVariant',
  'uiDensity',
  'formPresentation'
] as const satisfies readonly (keyof CustomizerPreferences)[];

function parseSettings(value: unknown) {
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return;
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const settings = value as Record<string, unknown>;
  if (preferenceKeys.some((key) => settings[key] != null && settings[key] !== '')) return settings;
}

export class CustomizerInitializer {
  constructor(
    private readonly store: Store,
    private readonly random = Math.random
  ) {}

  async load(signal: AbortSignal, read?: ReadUser) {
    let settings;
    if (read) {
      const before = { ...this.store.$state };
      const response = await read().catch(() => undefined);
      if (signal.aborted) return;
      // A late response must not overwrite edits made while the profile was loading.
      if (preferenceKeys.some((key) => before[key] !== this.store[key])) return;
      settings = parseSettings(response?.data?.customizer);
    }
    if (!signal.aborted) this.store.LOAD_PREFERENCES(settings ?? this.randomSettings());
  }

  private pick<const T>(options: readonly T[]): T {
    return options[Math.floor(this.random() * options.length)]!;
  }

  private randomSettings(): CustomizerPreferences {
    const theme = this.pick(this.pick(palettes));
    const { fontTheme, textScale, direction, layoutType } = this.store;
    return {
      version: 1,
      fontTheme,
      textScale,
      direction,
      layoutType,
      language: 'fa',
      actTheme: theme.name,
      themeMode: theme.dark ? 'dark' : 'light',
      surfaceStyle: this.pick(['premium-executive', 'minimal', 'precision', 'elevated', 'rounded', 'tonal', 'monochrome', 'glass']),
      menuOrientation: this.pick(['vertical', 'horizontal']),
      contentWidth: this.pick(['wide', 'compact']),
      compactHeader: this.random() < 0.5,
      inputBg: this.random() < 0.5,
      textFieldBorderRadius: Math.floor(this.random() * 25),
      textFieldVariant: this.pick(['outlined', 'filled', 'solo', 'plain', 'underlined']),
      uiDensity: this.pick(['default', 'comfortable', 'compact']),
      formPresentation: this.pick(['continuous', 'accordion', 'tabs', 'stepper'])
    };
  }
}
