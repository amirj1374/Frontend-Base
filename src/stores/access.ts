import { defineStore } from 'pinia';
import { markRaw } from 'vue';
import {
  evaluateAccess,
  UI_VISIBILITY_POLICY,
  type AccessEvaluationOptions,
  type AccessRequirement,
  type AccessStatus
} from '@/access/policy';
import type { PermissionSource, PermissionSourceContext } from '@/access/permissionSource';
import { normalizeAppError, type AppError } from '@/errors/appError';

/** In-flight loads per store instance (promises are kept out of reactive state). */
const pendingLoads = new WeakMap<object, Promise<void>>();

/**
 * Authorization state for the current session.
 *
 * The store is source-agnostic: `configure()` receives a PermissionSource
 * (token claims today, possibly a backend endpoint later) and a context
 * provider. Status is explicit (`idle → loading → ready | error`) and every
 * evaluation goes through the pure `evaluateAccess` policy.
 *
 * Default decisions (`canAccessApi`, `canAccessAny`) use UI_VISIBILITY_POLICY,
 * which preserves the pre-existing menu/element behaviour. Protected routes use
 * ROUTE_ACCESS_POLICY via `evaluate()`. A failed source always denies.
 */
export const useAccessStore = defineStore('access', {
  state: () => ({
    status: 'idle' as AccessStatus,
    /** Permissions granted for this session (meaning defined by the active source). */
    permissions: [] as string[],
    error: null as AppError | null,
    /** Identifier of the source that produced `permissions`. */
    sourceId: null as string | null,
    /** DEVELOPMENT ONLY: demo source granted everything (always false in production builds). */
    grantAll: false,
    /** Non-reactive configuration; never serialized. */
    source: null as PermissionSource | null,
    context: null as PermissionSourceContext | null,
    /** Incremented per load so a stale response can never overwrite a newer one. */
    generation: 0
  }),

  getters: {
    /** Backwards-compatible flag: true once permissions are authoritative. */
    loaded: (state) => state.status === 'ready',

    /** Whether the user holds a single permission (UI visibility policy). */
    canAccessApi:
      (state) =>
      (permission?: string | null): boolean =>
        evaluateAccess(
          { status: state.status, permissions: state.permissions, grantAll: state.grantAll },
          permission,
          UI_VISIBILITY_POLICY
        ),

    /** Whether the user holds at least one of the permissions (UI visibility policy). */
    canAccessAny(): (permissions?: string[] | null) => boolean {
      return (permissions?: string[] | null): boolean => {
        if (!permissions || permissions.length === 0) return true;
        return permissions.some((permission) => this.canAccessApi(permission));
      };
    }
  },

  actions: {
    /** Connects the permission source for this session and resets any previous snapshot. */
    configure(source: PermissionSource, context: PermissionSourceContext) {
      this.source = markRaw(source);
      this.context = markRaw(context);
      this.reset();
    },

    /** Reads the configured source. Never rejects: failures are recorded as `error`. */
    async load(): Promise<void> {
      const generation = ++this.generation;
      const { source, context } = this;
      if (!source || !context) {
        this.status = 'error';
        this.error = normalizeAppError(new Error('No permission source is configured'), 'configuration');
        return;
      }
      this.status = 'loading';
      this.error = null;
      try {
        const permissions = await source.load(context);
        if (generation !== this.generation) return;
        this.permissions = [...permissions];
        this.sourceId = source.id;
        this.grantAll = !import.meta.env.PROD && source.grantsAll === true;
        this.status = 'ready';
      } catch (error) {
        if (generation !== this.generation) return;
        this.permissions = [];
        this.sourceId = source.id;
        this.error = normalizeAppError(error, 'configuration');
        this.status = 'error';
      }
    },

    /** Loads once when idle, joins an in-flight load, and resolves immediately when ready or failed. */
    ensureLoaded(): Promise<void> {
      if (this.status === 'loading') return pendingLoads.get(this) ?? Promise.resolve();
      if (this.status !== 'idle') return Promise.resolve();
      const pending = this.load().finally(() => {
        if (pendingLoads.get(this) === pending) pendingLoads.delete(this);
      });
      pendingLoads.set(this, pending);
      return pending;
    },

    /** Evaluates a requirement with an explicit policy (e.g. ROUTE_ACCESS_POLICY). */
    evaluate(requirement: AccessRequirement, options: AccessEvaluationOptions = UI_VISIBILITY_POLICY) {
      return evaluateAccess({ status: this.status, permissions: this.permissions, grantAll: this.grantAll }, requirement, options);
    },

    /** Drops the session snapshot (logout / session end). Source configuration is kept. */
    clear() {
      this.reset();
    },

    reset() {
      this.generation++;
      this.status = 'idle';
      this.permissions = [];
      this.error = null;
      this.sourceId = null;
      this.grantAll = false;
    }
  }
});
