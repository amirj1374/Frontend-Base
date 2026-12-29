import { describe, expect, it } from 'vitest';
import { checkScrollbarCss } from '../../scripts/check-scrollbar-css.mjs';

describe('initial CSS ownership', () => {
  const base = '.ps{overflow-anchor:none;overflow:hidden!important}';
  const rails = '.ps__rail-x{height:15px}.ps__rail-y{width:15px}';

  it('accepts app overrides alongside one base', () => {
    expect(() => checkScrollbarCss('@layer overrides;' + base + rails + '.ps{position:relative}')).not.toThrow();
  });

  it.each([base + rails + base, rails, base, base + '.ps__rail-x{}'])('rejects duplicate or incomplete scrollbar CSS %s', (css) => {
    expect(() => checkScrollbarCss(css)).toThrow(/PerfectScrollbar/);
  });
});
