import { describe, expect, it } from 'vitest';
import { adaptiveSidebarWidth } from './sidebarWidth';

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
