import { describe, expect, it } from 'vitest';
import { palettes, themes } from './palettes';

describe('customizer palettes', () => {
  it('keeps every base name paired with a distinct dark variant', () => {
    expect(Object.keys(themes)).toHaveLength(palettes.length * 2);
    for (const [light, dark] of palettes) {
      expect(light.dark).toBe(false);
      expect(dark.dark).toBe(true);
      expect(dark.name).toBe('Dark' + light.name);
    }
  });

  for (const { name, colors } of Object.values(themes)) {
    it.each(['primary', 'error'] as const)(name + ' has readable text on the %s fill', (role) => {
      expect(colors[role]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(colors.secondary).toMatch(/^#[0-9a-f]{6}$/i);
      const channels = colors[role]!.slice(1)
        .match(/../g)!
        .map((value) => parseInt(value, 16) / 255);
      const luminance = channels.reduce(
        (sum, c, i) => sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
        0
      );
      const ink = colors[role === 'primary' ? 'on-primary' : 'on-error'] === '#FFFFFF' ? 1 : 0;
      expect((Math.max(luminance, ink) + 0.05) / (Math.min(luminance, ink) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
