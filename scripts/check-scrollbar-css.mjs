// The full UI Kit stylesheet owns the baseline. Overrides may add .ps rules.
export function checkScrollbarCss(css) {
  const bases = css.match(/(?:^|[;{}\s])\.ps\s*\{[^{}]*overflow-anchor:\s*none\b/g) ?? [];
  if (bases.length !== 1 || !css.includes('.ps__rail-x') || !css.includes('.ps__rail-y')) {
    throw new Error('Expected one PerfectScrollbar base and both rails in initial CSS. Check UI Kit and app imports.');
  }
}
