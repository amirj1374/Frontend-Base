import { defineStore } from 'pinia';
import { getAuthenticationService } from '@/auth/service';
import type { TokenClaims } from '@/auth/contracts';
import { useAccessStore } from '@/stores/access';
import { clearReferenceCache } from '@/services/referenceCache';

/**
 * Identity claims read by the UI. The identity provider owns the claim set;
 * every field is optional and nothing here grants access.
 */
export interface UserClaims {
  sub?: string;
  preferred_username?: string;
  name?: string;
  branchCode?: string;
  positionCode?: string;
  position?: string;
  lotusRoles?: string[];
  exp?: number;
  iat?: number;
}

/**
 * Session state mirrored from the authentication service.
 *
 * Tokens are never stored here or in browser storage: the authentication
 * service owns them in memory. The bootstrap wires the service's session events
 * to `setSession` / `clearSession`, so router, HTTP client and UI read one state.
 */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    claims: null as UserClaims | null,
    authenticated: false
  }),

  getters: {
    isAuthenticated: (state) => state.authenticated,
    displayName: (state) => state.claims?.name || '',
    username: (state) => state.claims?.preferred_username || '',
    branchCode: (state) => state.claims?.branchCode || '',
    position: (state) => state.claims?.position || '',
    positionCode: (state) => state.claims?.positionCode || '',
    lotusRoles: (state) => state.claims?.lotusRoles || [],
    hasRole: (state) => (role: string) => state.claims?.lotusRoles?.includes(role) ?? false
  },

  actions: {
    /** Session started or renewed. */
    setSession(claims: TokenClaims | null) {
      this.claims = claims ? ({ ...claims } as UserClaims) : null;
      this.authenticated = true;
    },

    /** Session ended: drop identity, authorization snapshot and session-scoped caches. */
    clearSession() {
      this.claims = null;
      this.authenticated = false;
      useAccessStore().clear();
      // Drop cached reference data so a different session never sees stale lookups.
      clearReferenceCache();
    },

    /** User-initiated logout. */
    logout() {
      this.clearSession();
      void getAuthenticationService().logout();
    }
  }
});
