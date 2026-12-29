# Permissions and Access Policy

Authorization decides *what* an authenticated user may see and do. Frontend checks govern route, menu and element visibility only; they never replace backend authorization.

> **Status: infrastructure only.** The final Keycloak role/permission contract (claim names, role mappings, permission codes, backend requirements) is **not defined yet**. Nothing in this layer invents business permissions. Existing permission strings in `src/config/pageAccess.ts` are compatibility mappings, preserved unchanged.

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Evaluation policy (pure) | `src/access/policy.ts` | `evaluateAccess(snapshot, requirement, options)`; status handling; `ROUTE_ACCESS_POLICY`, `UI_VISIBILITY_POLICY` |
| Permission sources (adapters) | `src/access/permissionSource.ts` | Turn upstream facts into a permission list: static, token-claim, async/back-end |
| **Application source (integration point)** | `src/access/sources.ts` | Chooses the source per auth mode |
| State | `src/stores/access.ts` | `status` (`idle → loading → ready \| error`), `permissions`, `error`; `configure`, `ensureLoaded`, `evaluate`, `clear` |
| Route requirements | `src/config/pageAccess.ts`, route `meta.permission` | Requirement per path (longest segment prefix) or per route |
| Consumers | `src/router/guard.ts`, `src/layouts/full/vertical-sidebar/sidebarItem.ts`, `v-can`, `useAccess`, UI Kit evaluator (`src/app/plugins.ts`) | Ask the store; never inspect tokens |

Authentication and authorization meet only in `src/app/bootstrap.ts`, which hands the store a `PermissionSourceContext` (`getAccessToken`, `getTokenClaims`). The access layer has no Keycloak dependency.

## Decision rules

| Snapshot state | Protected routes (`ROUTE_ACCESS_POLICY`) | Menus / elements (`UI_VISIBILITY_POLICY`) |
| --- | --- | --- |
| No requirement | allow | allow |
| `idle` / `loading` | **deny** | **deny** (hide/disable) |
| `ready`, empty list | **deny** | **deny** |
| `ready`, listed | allow if held (`any` by default) | allow if held |
| `error` (source failed) | **deny** | **deny** |

- Unknown never grants (approved decision A6). Elements **without** a requirement are always shown.
- To disable instead of hide: `:disabled="!can('<permission>')"` (`useAccess`), or UI Kit `<PermissionGuard mode="disable">`.
- Demo mode (development only) runs the **same** guard and policy; its demo source grants every permission by default (`VITE_DEMO_PERMISSIONS`, see docs/development/ENVIRONMENTS.md). Never present in production bundles.
- `VITE_DEV_PERMISSION_BYPASS` remains a development-only visual bypass.
- UI visibility is convenience only; the backend must enforce authorization for every protected operation.

## Integration points for the final contract

1. **Where permissions come from** — replace `PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE` in `src/access/sources.ts`:
   - token-derived: `createClaimPermissionSource('id', (claims) => <path to the list>)`
   - backend-derived: `createAsyncPermissionSource('id', async (ctx) => (await http.get('<endpoint>')).data)`
   The provisional source reads `resource_access.VOSOOL.roles`, the location used before this infrastructure. It is not a production contract.
2. **What each page requires** — `PAGE_REQUIRED_PERMISSION` in `src/config/pageAccess.ts`, or `meta.permission` on a route record (the deepest non-empty value wins).
3. **Permission refresh** — bootstrap compares the claim source revision (sorted, normalized effective list) after token renewal. Duplicate events and order-only changes do not reload. A changed revision resets the snapshot before ensureLoaded. Loading denies protected requirements, stale generations cannot publish, and a failed source may retry on the next renewal. Sources without a revision (including static demo) retain their initial load behavior. A future remote source needs an explicit refresh trigger.
4. **UI visibility default** — `UI_VISIBILITY_POLICY` in `src/access/policy.ts` (see deferred decision above).
5. **UI Kit** — receives only a generic `(permission: string) => boolean` evaluator in `src/app/plugins.ts`. Note that UI Kit treats a permission **array** as "all", while this application's arrays mean "any"; use UI Kit's explicit `{ any }` / `{ all }` form.

## Legacy path

The older menu-role model (`src/stores/permissions.ts`, `v-permission`, `usePermissions`, `useRouteGuard`, hard-coded `SMP_*` roles) was removed on 2026-12-21 (remediation A7): it had no template or runtime consumers. All authorization goes through `src/access/` and the access store described above.

## Current route on renewal

The application registers watchRouteAccess after installing the router and detaches it on unmount. Once access settles, an active route with a denied requirement is replaced with the existing forbidden route. Public routes and error pages remain unaffected. The provisional mapping and both access policies are unchanged. Both v-can and AccessGate re-evaluate the current UI policy as the snapshot or requirement changes.

## Reactive visibility

Import AccessGate from `@/components/common/AccessGate.vue` for protected content that must be unmounted. Supply an existing requirement. The default slot exists only when allowed. The optional fallback slot is rendered otherwise.

```vue
<AccessGate :requirement="requirement">
  <Editor />
  <template #fallback><ReadOnlySummary /></template>
</AccessGate>
<button v-can="requirement">{{ label }}</button>
```

The globally registered v-can directive preserves component instances and their state. A denied element stays in the DOM with display:none and inert. Granting access restores its previous inline display and inert values. The effect stops on unmount. Use one HTML root and avoid competing display directives on that root. For sensitive slot contents prefer AccessGate or a reactive v-if.

Both paths call the same store evaluator as the rest of the UI. Arrays use any-match, missing requirements are public, and protected content is denied during loading, failure or a cleared session under the normal policy. No new permission codes are defined. UI visibility does not authorize requests.
