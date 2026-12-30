import type { NavNode } from '@amirjalili1374/ui-kit/layout';
import { requiredPermissionFor } from '@/config/pageAccess';
import { messages } from '@/messages';
import { menuIcons } from './menuIcons';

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
  { id: 'dashboard', title: messages.navigation.dashboard, icon: menuIcons.dashboard, to: '/', aliases: ['خانه', 'home'], order: 0 },
  {
    id: 'lending',
    title: messages.lending.group,
    icon: menuIcons.payment,
    order: 2,
    children: [
      {
        id: 'lending.products',
        title: messages.lending.manage,
        aliases: [messages.lending.create, messages.lending.edit, messages.lending.view],
        icon: menuIcons.list,
        to: '/lending/products',
        order: 0
      },
      {
        id: 'lending.basic',
        title: messages.lending.basic,
        aliases: [messages.lending.basicAlias],
        icon: menuIcons.information,
        to: '/lending/facility-basic-info',
        order: 1
      },
      {
        id: 'lending.approval',
        title: messages.approval.title,
        aliases: [messages.approval.loanSelect],
        icon: menuIcons.information,
        to: '/lending/approval-request',
        order: 2
      },
      {
        id: 'lending.approvalView',
        title: messages.inquiry.approval,
        icon: menuIcons.information,
        to: '/lending/approval-view',
        order: 3
      },
      {
        id: 'lending.loanFile',
        title: messages.inquiry.loan,
        icon: menuIcons.information,
        to: '/lending/loan-file',
        order: 4
      },
      {
        id: 'lending.customerObligations',
        title: messages.customerInquiry.obligations,
        icon: menuIcons.list,
        to: '/lending/customer-obligations',
        order: 5
      },
      {
        id: 'lending.customerGuarantees',
        title: messages.customerInquiry.guarantees,
        icon: menuIcons.list,
        to: '/lending/customer-guarantees',
        order: 6
      }
    ]
  },
  {
    id: 'collateral',
    title: messages.collateral.navigationGroup,
    icon: menuIcons.collateral,
    order: 1,
    children: [
      {
        id: 'collateral.basic',
        title: messages.collateral.title,
        icon: menuIcons.information,
        to: '/collateral/basic-information',
        order: 0
      },
      { id: 'collateral.register', title: messages.pledge.register, to: '/collateral/register', order: 1 },
      { id: 'collateral.assign', title: messages.pledge.assign, to: '/collateral/assign', order: 2 }
    ]
  }
];

/** Attaches each routed node's requirement from `pageAccess` (public routes get none). */
export function withPagePermissions(nodes: NavNode[]): NavNode[] {
  return nodes.map((node) => {
    const permission = node.to ? requiredPermissionFor(node.to) : undefined;
    return {
      ...node,
      icon: node.icon ?? menuIcons.default,
      ...(permission !== undefined ? { permission } : {}),
      children: node.children ? withPagePermissions(node.children) : undefined
    };
  });
}
