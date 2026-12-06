import runtimeConfig from '@/config/runtime';
import { router } from '@/router';
import { ROUTE_NAMES } from '@/router/names';
import { getAuthenticationService } from '@/auth/service';
import { useAccessStore } from '@/stores/access';
import { fetchWrapper } from '@/utils/helpers/fetch-wrapper';
import { clearReferenceCache } from '@/services/referenceCache';
import { defineStore } from 'pinia';
import { decodeJwt } from '@/utils/jwt';
import type { UserInfoResponse } from '@/types/models/userInfo';

const baseUrl = `${runtimeConfig.apiBaseUrl}/users`;

export interface UserClaims {
  sub: string;
  preferred_username?: string;
  name?: string;
  branchCode?: string;
  positionCode?: string;
  position?: string;
  lotusRoles?: string[];
  exp?: number;
  iat?: number;
}

export type AuthenticatedUser = Partial<UserInfoResponse> & {
  id?: string | number;
  name?: string;
  token?: string;
};

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null') as AuthenticatedUser | null,
    claims: JSON.parse(localStorage.getItem('claims') || 'null') as UserClaims | null,
    returnUrl: null as string | null
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    token: (state) => state.user?.token || null,
    displayName: (state) => state.claims?.name || '',
    username: (state) => state.claims?.preferred_username || '',
    branchCode: (state) => state.claims?.branchCode || '',
    position: (state) => state.claims?.position || '',
    positionCode: (state) => state.claims?.positionCode || '',
    lotusRoles: (state) => state.claims?.lotusRoles || [],
    hasRole: (state) => (role: string) => state.claims?.lotusRoles?.includes(role) ?? false
  },

  actions: {
    setUser(user: AuthenticatedUser) {
      this.user = user;
      localStorage.setItem('user', JSON.stringify(user));

      const token = user?.token;
      if (token) {
        const decoded = decodeJwt<UserClaims>(token);
        this.claims = decoded;
        localStorage.setItem('claims', JSON.stringify(decoded));
      }
    },

    setToken(token: string) {
      if (!this.user) {
        this.user = {};
      }

      this.user.token = token;
      localStorage.setItem('user', JSON.stringify(this.user));

      const decoded = decodeJwt<UserClaims>(token);
      this.claims = decoded;
      localStorage.setItem('claims', JSON.stringify(decoded));
    },

    clearAuth() {
      this.user = null;
      this.claims = null;
      localStorage.removeItem('user');
      localStorage.removeItem('claims');
      useAccessStore().clear();
      // Drop cached reference data so a different session never sees stale lookups.
      clearReferenceCache();
    },

    async login(username: string, password: string) {
      const user = await fetchWrapper.post(`${baseUrl}/authenticate`, { username, password });

      this.setUser(user);

      if (runtimeConfig.authMode === 'initializer' || runtimeConfig.authMode === 'dev') {
        // Initialization is owned by the application bootstrap. Login keeps the
        // compatibility branch without starting a competing initialization.
      }

      await router.push(this.returnUrl || { name: ROUTE_NAMES.dashboard });
    },

    logout() {
      this.clearAuth();

      void getAuthenticationService(runtimeConfig.authMode).logout();
    }
  }
});
