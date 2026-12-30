import { ROUTE_NAMES } from './names';
import { messages } from '@/messages';

const MainRoutes = {
  path: '/main',
  meta: {
    requiresAuth: true
  },
  redirect: { name: ROUTE_NAMES.dashboard },
  component: () => import('@/layouts/full/FullLayout.vue'),
  children: [
    {
      path: '/lending/products',
      name: 'LendingProducts',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.lending.manage },
      component: () => import('@/views/lending/FacilityManagement.vue')
    },
    {
      path: '/lending/facility-basic-info',
      name: 'LendingFacilityBasicInfo',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.lending.basic },
      component: () => import('@/views/lending/FacilityBasicInfo.vue')
    },
    {
      path: '/lending/approval-request',
      name: 'LendingApprovalRequest',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.approval.title },
      component: () => import('@/views/lending/ApprovalRequest.vue')
    },
    {
      path: '/lending/approval-view',
      name: 'LendingApprovalView',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.inquiry.approval },
      props: { kind: 'approval' },
      component: () => import('@/views/lending/LoanInquiryPage.vue')
    },
    {
      path: '/lending/loan-file',
      name: 'LendingLoanFile',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.inquiry.loan },
      props: { kind: 'loan' },
      component: () => import('@/views/lending/LoanInquiryPage.vue')
    },
    {
      path: '/lending/customer-obligations',
      name: 'LendingCustomerObligations',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.customerInquiry.obligations },
      props: { kind: 'obligations' },
      component: () => import('@/views/lending/CustomerInquiryPage.vue')
    },
    {
      path: '/lending/customer-guarantees',
      name: 'LendingCustomerGuarantees',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.customerInquiry.guarantees },
      props: { kind: 'guarantees' },
      component: () => import('@/views/lending/CustomerInquiryPage.vue')
    },
    {
      path: '/collateral/register',
      name: 'CollateralRegister',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.pledge.register },
      props: { mode: 'register' },
      component: () => import('@/views/collateral/LoanCollateral.vue')
    },
    {
      path: '/collateral/assign',
      name: 'CollateralAssign',
      meta: { requiresAuth: true, pageBreadcrumb: true, title: messages.pledge.assign },
      props: { mode: 'assign' },
      component: () => import('@/views/collateral/LoanCollateral.vue')
    },
    {
      path: '/collateral/basic-information',
      name: 'CollateralBasicInformation',
      meta: { requiresAuth: true, pageBreadcrumb: true },
      component: () => import('@/views/collateral/BasicInformation.vue')
    },
    {
      path: '/',
      name: ROUTE_NAMES.dashboard,
      meta: { requiresAuth: true, permission: '' },
      component: () => import('@/views/dashboards/default/Dashboard.vue')
    },
    {
      path: '/components',
      name: ROUTE_NAMES.componentShowcase,
      meta: { requiresAuth: true, permission: '', title: messages.showcase.title },
      component: () => import('@/views/ComponentShowcase.vue')
    },
    // DEVELOPMENT ONLY: navigation stress fixture target (src/navigation/devNavigationFixture.ts) and the
    // Adaptive Form showcase.
    // Compiled out of production builds.
    ...(import.meta.env.DEV
      ? [
          {
            path: '/dev/navigation/:segments(.*)*',
            name: 'DevNavigationFixture',
            meta: { requiresAuth: true, permission: '' },
            component: () => import('@/views/dev/NavigationFixturePage.vue')
          },
          {
            // Adaptive Form showcase (AppForm/FormSection); layout follows Customizer › چیدمان فرم‌ها.
            path: '/dev/adaptive-form',
            name: 'DevAdaptiveFormShowcase',
            meta: { requiresAuth: true, permission: '' },
            component: () => import('@/views/dev/AdaptiveFormShowcase.vue')
          }
        ]
      : [])
  ]
};

export default MainRoutes;
