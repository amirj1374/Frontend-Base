/**
 * Replaceable permission-source adapters.
 *
 * A PermissionSource turns *some* upstream fact (token claims, a backend
 * endpoint, a fixed list) into a flat list of permission strings. The access
 * store and evaluator never know which source is active, so the future
 * Keycloak/back-end permission contract can be connected by swapping the
 * source — without touching routes, menus, directives or components.
 *
 * Adapters must not invent permissions: malformed input yields an empty list
 * (token sources) or an error (async sources), never a grant.
 */

/** What a source may read. Supplied by the application; decoupled from any auth implementation. */
export interface PermissionSourceContext {
  /** Current access token, or null (e.g. demo mode). */
  getAccessToken(): string | null;
  /** Decoded token claims, or null. */
  getTokenClaims(): Readonly<Record<string, unknown>> | null;
}

export interface PermissionSource {
  /** Stable identifier used in diagnostics. */
  readonly id: string;
  /**
   * DEVELOPMENT ONLY. When true the source grants every UI permission. Honoured
   * only by the demo source outside production builds (`import.meta.env.PROD`);
   * production sources must never set it.
   */
  readonly grantsAll?: boolean;
  /** Stable representation of the facts this source consumes across token renewals. */
  revision?(context: PermissionSourceContext): string;
  /** Resolves the permission list. Rejection moves the access store to `error` (deny). */
  load(context: PermissionSourceContext): Promise<readonly string[]>;
}

/** Keeps only non-empty strings; anything that is not an array yields an empty list. */
export function normalizePermissionList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && item.trim() !== ''))];
}

/** Fixed permission list (demo mode, tests, or an explicitly configured environment). */
export function createStaticPermissionSource(id: string, permissions: readonly string[]): PermissionSource {
  const list = Object.freeze(normalizePermissionList(permissions));
  return { id, load: async () => list };
}

/**
 * Permissions derived from decoded token claims. `select` locates the raw value;
 * missing or malformed claims produce an empty list (no access granted by the source).
 */
export function createClaimPermissionSource(id: string, select: (claims: Readonly<Record<string, unknown>>) => unknown): PermissionSource {
  function read(context: PermissionSourceContext) {
    const claims = context.getTokenClaims();
    return claims ? normalizePermissionList(select(claims)) : [];
  }
  return { id, revision: (context) => JSON.stringify(read(context).sort()), load: async (context) => read(context) };
}

/**
 * Permissions fetched asynchronously (e.g. a backend endpoint). Errors propagate,
 * so the access store records `error` and every policy denies.
 */
export function createAsyncPermissionSource(id: string, loader: (context: PermissionSourceContext) => Promise<unknown>): PermissionSource {
  return { id, load: async (context) => normalizePermissionList(await loader(context)) };
}
