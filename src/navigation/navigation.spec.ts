import { describe, expect, it } from 'vitest';
import { buildNavIndex, searchNav, type NavNode } from '@amirjalili1374/ui-kit';
import { devNavigationFixture } from './devNavigationFixture';
import { productionNavigation, withPagePermissions } from './menu';
import { menuIcons } from './menuIcons';
import { navigationScope, scopeTag, shouldLoadDevFixture } from './useAppNavigation';

const countRoutes = (nodes: NavNode[]): number =>
  nodes.reduce((total, node) => total + (node.to ? 1 : 0) + countRoutes(node.children ?? []), 0);
const maxDepth = (nodes: NavNode[], depth = 1): number =>
  Math.max(depth, ...nodes.map((node) => (node.children ? maxDepth(node.children, depth + 1) : depth)));

describe('production navigation', () => {
  it('keeps explicit icons and supplies a default at every depth', () => {
    const [group] = withPagePermissions([
      { id: 'group', title: 'Group', icon: menuIcons.settings, children: [{ id: 'page', title: 'Page', to: '/' }] }
    ]);
    expect(group.icon).toBe(menuIcons.settings);
    expect(group.children?.[0].icon).toBe(menuIcons.default);
  });
  it('places collateral information under the collateral breadcrumb', () => {
    const index = buildNavIndex(productionNavigation);
    expect(index.trail('collateral.basic').map((entry) => entry.id)).toEqual(['collateral', 'collateral.basic']);
  });
  it('takes page permissions from pageAccess (same map as the route guard)', () => {
    const tree = withPagePermissions([
      { id: 'a', title: 'A', to: '/facilities' },
      { id: 'b', title: 'B', to: '/ocp/123' },
      { id: 'c', title: 'C', to: '/' }
    ]);
    expect(tree[0].permission).toEqual(['fac:due:view', 'fac:overdue:view']);
    expect(tree[1].permission).toBe('ocp:view'); // nested route inherits its section
    expect(tree[2].permission).toBeUndefined(); // public
  });

  it('hides gated entries from users without the permission', () => {
    const tree = withPagePermissions([{ id: 'ocp', title: 'OCP', to: '/ocp' }, ...productionNavigation]);
    const denied = buildNavIndex(tree, () => false);
    expect(denied.get('ocp')).toBeUndefined();
    expect(denied.get('dashboard')).toBeDefined();
    expect(buildNavIndex(tree, (permission) => permission === 'ocp:view').get('ocp')).toBeDefined();
  });
});

describe('development navigation fixture', () => {
  it('gives every sample page a unique alias code', () => {
    const aliases = buildNavIndex(devNavigationFixture).routable.flatMap((entry) => entry.aliases);
    expect(new Set(aliases).size).toBe(aliases.length);
  });

  it('is large, deep, uniquely identified and carries no permissions', () => {
    const index = buildNavIndex(devNavigationFixture); // throws on duplicate ids
    expect(countRoutes(devNavigationFixture)).toBeGreaterThanOrEqual(400);
    expect(maxDepth(devNavigationFixture)).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(devNavigationFixture)).not.toContain('"permission"');
    expect(index.routable.every((entry) => entry.to?.startsWith('/dev/'))).toBe(true);
    expect(index.get('dev.adaptive-form')?.to).toBe('/dev/adaptive-form');
  });

  it('is searchable with Arabic letters and Persian digits', () => {
    const index = buildNavIndex(devNavigationFixture);
    expect(searchNav(index, 'ثبت وثيقه').length).toBeGreaterThan(0);
    expect(searchNav(index, 'WPF-۰۱۰۰۰')[0]?.entry.id).toBe('dev.deposit.g0.p0.d0'); // deepest level, Persian digits
    expect(searchNav(index, 'WPF-٠٣٠٠')[0]?.entry.id).toBe('dev.collateral.g0.p0'); // Arabic digits
  });

  it('loads only in a DEMO development server', () => {
    expect(shouldLoadDevFixture({ DEV: true }, 'demo')).toBe(true);
    expect(shouldLoadDevFixture({ DEV: true }, 'keycloak')).toBe(false);
    expect(shouldLoadDevFixture({ DEV: false }, 'demo')).toBe(false);
  });
});

describe('favorites/recents scope', () => {
  it('separates users and DEMO sessions and never contains the raw user id', () => {
    const keycloakUser = navigationScope('keycloak', 'jdoe');
    expect(keycloakUser).not.toBe(navigationScope('keycloak', 'asmith'));
    expect(keycloakUser).not.toBe(navigationScope('demo', 'jdoe'));
    expect(keycloakUser).not.toContain('jdoe');
    expect(navigationScope('keycloak', undefined)).toBe(`keycloak:${scopeTag('anonymous')}`);
  });
});
