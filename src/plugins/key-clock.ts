import type { App } from 'vue';
import VueKeycloakJs from '@dsb-norge/vue-keycloak-js';
import runtimeConfig from '@/config/runtime';
import type { KeycloakInstance } from '@/auth/contracts';

let keycloakInstance: KeycloakInstance | null = null;

/** The raw keycloak-js instance once Keycloak is ready, otherwise null. */
export function getKeycloakInstance(): KeycloakInstance | null {
  return keycloakInstance;
}

export function setKeycloakInstanceForTesting(instance: KeycloakInstance | null): void {
  keycloakInstance = instance;
}

export interface KeycloakLifecycleCallbacks {
  /** A background or on-demand token refresh succeeded. */
  onTokenRefreshed?(instance: KeycloakInstance): void;
  /** The wrapper's background refresh failed; the session can no longer be renewed. */
  onRefreshFailed?(instance: KeycloakInstance): void;
  /** keycloak-js cleared the session (logout, or token cleared after a failed refresh). */
  onLoggedOut?(instance: KeycloakInstance): void;
}

/**
 * Installs Keycloak and resolves with the raw keycloak-js instance once it is
 * initialized. `onLoad: 'login-required'` redirects an unauthenticated user to
 * Keycloak before the application mounts.
 *
 * The wrapper refreshes the token in the background (every 10 s when it expires
 * within 60 s). On-demand refresh after a 401 is handled by the auth service.
 */
export function setupKeycloak(app: App, callbacks: KeycloakLifecycleCallbacks = {}): Promise<KeycloakInstance> {
  return new Promise((resolve, reject) => {
    try {
      app.use(VueKeycloakJs, {
        config: runtimeConfig.keycloak,
        init: {
          flow: 'standard',
          checkLoginIframe: false,
          onLoad: 'login-required',
          pkceMethod: 'S256'
        },
        logout: { redirectUri: window.location.origin },
        // vue-keycloak-js calls onReady(rawKeycloakInstance, reactiveWrapper).
        onReady: (instance: KeycloakInstance) => {
          keycloakInstance = instance;
          resolve(instance);
        },
        onAuthRefreshSuccess: (instance: KeycloakInstance) => callbacks.onTokenRefreshed?.(instance),
        onAuthRefreshError: (instance: KeycloakInstance) => callbacks.onRefreshFailed?.(instance),
        onAuthLogout: (instance: KeycloakInstance) => callbacks.onLoggedOut?.(instance),
        onInitError: (error: unknown) => {
          keycloakInstance = null;
          reject(error);
        }
      });
    } catch (error) {
      keycloakInstance = null;
      reject(error);
    }
  });
}
