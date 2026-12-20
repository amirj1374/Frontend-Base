export const ROUTE_NAMES = {
  dashboard: 'Dashboard',
  componentShowcase: 'ComponentShowcase',
  facilities: 'Facilities',
  forbidden: 'Forbidden',
  notFound: 'NotFound'
} as const;

export const ROUTE_PATHS = {
  dashboard: '/',
  componentShowcase: '/components',
  facilities: '/facilities',
  legacyMainFacilities: '/main/facilities',
  legacyApproval: '/approval',
  forbidden: '/error/403'
} as const;
