/**
 * Page-level access control.
 *
 * Maps a route/menu path to the permission(s) that gate it. The permission strings
 * are existing compatibility mappings; their meaning is defined by the active
 * permission source (see src/access/sources.ts and docs/architecture/PERMISSIONS.md).
 *
 * Value can be:
 *  - a single permission string  → page shown if the user has it.
 *  - an array of permissions      → page shown if the user has ANY of them (canAny).
 *    Used for multi-tab pages: visible if at least one list tab is allowed.
 *
 * A path is gated by its longest listed prefix on a segment boundary, so nested
 * routes (e.g. `/facilities/123`) inherit their section's requirement. A path with
 * no listed prefix (e.g. the dashboard) requires authentication only.
 */
export const PAGE_REQUIRED_PERMISSION: Readonly<Record<string, string | string[]>> = {
  '/facilities': ['fac:due:view', 'fac:overdue:view'],
  '/guarantees': ['gt:paid:view', 'gt:unpaid:view'],
  '/currency-guarantees': ['cgt:paid:view', 'cgt:unpaid:view'],
  '/letter-of-credit': ['lc:paid:view', 'lc:unpaid:view'],
  '/documentary-collection': 'dc:view',
  '/ocp': 'ocp:view',
  '/sms': ['sms:due:view', 'sms:overdue:view'],
  '/warnings': ['wrn:report:view', 'wrn:waiting:view', 'wrn:whitelist-hq:view', 'wrn:whitelist-branch:view'],
  '/settings': 'set:manage',
  '/default-messages': 'msg:view'
  // '/' (dashboard) → public
};

/** Permission(s) that gate the given path, or undefined when the path is public. */
export function requiredPermissionFor(path?: string): string | string[] | undefined {
  if (!path) return undefined;
  const normalized = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (Object.hasOwn(PAGE_REQUIRED_PERMISSION, normalized)) return PAGE_REQUIRED_PERMISSION[normalized];
  let match: string | undefined;
  for (const prefix of Object.keys(PAGE_REQUIRED_PERMISSION)) {
    if (normalized.startsWith(`${prefix}/`) && (!match || prefix.length > match.length)) match = prefix;
  }
  return match ? PAGE_REQUIRED_PERMISSION[match] : undefined;
}
