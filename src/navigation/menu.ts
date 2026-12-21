import { IconHome } from '@tabler/icons-vue';
import type { NavNode } from '@amirjalili1374/ui-kit';
import { requiredPermissionFor } from '@/config/pageAccess';
import { messages } from '@/messages';

/**
 * Production navigation (single source for sidebar, command palette, favorites/recents,
 * breadcrumbs and the horizontal header menu).
 *
 * Rules (see docs/architecture/NAVIGATION.md):
 * - `id` is stable and never reused: favorites/recents persist it.
 * - Do not put permissions here: a page's requirement comes from `config/pageAccess.ts` by route,
 *   the same map the route guard uses, so menu and guard cannot disagree.
 * - Migrated WPF menus go here as explicit entries (with the WPF title as an alias where useful).
 */
export const productionNavigation: NavNode[] = [
  { id: 'dashboard', title: messages.navigation.dashboard, icon: IconHome, to: '/', aliases: ['خانه', 'home'], order: 0 }
];

/** Attaches each routed node's requirement from `pageAccess` (public routes get none). */
export function withPagePermissions(nodes: NavNode[]): NavNode[] {
  return nodes.map((node) => {
    const permission = node.to ? requiredPermissionFor(node.to) : undefined;
    return {
      ...node,
      ...(permission !== undefined ? { permission } : {}),
      children: node.children ? withPagePermissions(node.children) : undefined
    };
  });
}
