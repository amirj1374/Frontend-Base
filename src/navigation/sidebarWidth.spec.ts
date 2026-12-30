import { describe, expect, it } from 'vitest';
import { adaptiveSidebarWidth, sidebarRailWidth } from './sidebarWidth';

describe('adaptiveSidebarWidth', () => {
  it('widens with the deepest expanded level and shrinks back', () => {
    expect([0, 1, 2, 3, 4, 7].map((depth) => adaptiveSidebarWidth(depth, 1920))).toEqual([280, 320, 360, 400, 440, 440]);
    expect(adaptiveSidebarWidth(0, 1920)).toBe(280);
  });

  it('caps desktop width at 30% of the viewport (content keeps its space)', () => {
    expect(adaptiveSidebarWidth(4, 1440)).toBe(432);
    expect(adaptiveSidebarWidth(4, 1280)).toBe(384);
    expect(adaptiveSidebarWidth(0, 1280)).toBe(280);
  });

  it('keeps overlay drawers inside tablet and mobile screens', () => {
    expect(adaptiveSidebarWidth(4, 1024)).toBe(440);
    expect(adaptiveSidebarWidth(4, 768)).toBe(440);
    expect(adaptiveSidebarWidth(4, 390)).toBe(351);
    expect(adaptiveSidebarWidth(0, 300)).toBe(270);
  });
});

it('fits desktop surfaces without shrinking the overlay or removing depth expansion', () => {
  expect(adaptiveSidebarWidth(1, 1440, 'precision')).toBe(232);
  expect(adaptiveSidebarWidth(1, 1440, 'minimal')).toBe(272);
  expect(adaptiveSidebarWidth(2, 1440, 'minimal')).toBe(312);
  expect(adaptiveSidebarWidth(1, 390, 'precision')).toBe(320);
  expect(adaptiveSidebarWidth(4, 1280, 'glass')).toBe(384);
});

describe('sidebar rail', () => {
  it.each(['rounded', 'glass'])('preserves the icon column inside the desktop %s frame', (surface) => {
    expect(sidebarRailWidth(surface, 1920)).toBe(98);
    expect(sidebarRailWidth(surface, 1280)).toBe(98);
    expect(sidebarRailWidth(surface, 1279)).toBe(78);
  });
  it('keeps the original width for unframed styles', () => {
    expect(sidebarRailWidth('premium-executive', 1920)).toBe(78);
  });
});
