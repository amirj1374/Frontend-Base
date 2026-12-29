import { createApp, type App as VueApp } from 'vue';
import { createPinia } from 'pinia';
import App from '@/App.vue';
import runtimeConfig from '@/config/runtime';
import { getAuthenticationService } from '@/auth/service';
import { createApplicationPermissionSource } from '@/access/sources';
import { registerApplicationPlugins, registerStatePlugin } from './plugins';
import { runApplicationInitialization } from './initialization';
import { useAccessStore } from '@/stores/access';
import { useAuthStore } from '@/stores/auth';

export interface BootstrapDependencies {
  createVueApp: () => VueApp;
  /** Authenticates and prepares authorization before any navigation happens. */
  initializeSession: (app: VueApp) => Promise<void>;
  initialize: () => Promise<void>;
  registerPlugins: (app: VueApp) => void;
  mount: (app: VueApp) => void;
}

/**
 * Keys written by earlier versions that persisted tokens/claims in localStorage.
 * Tokens now live only in memory; leftovers are removed on every start.
 */
const LEGACY_AUTH_STORAGE_KEYS = ['authToken', 'user', 'claims'] as const;

export function purgeLegacyAuthStorage(storage: Pick<Storage, 'removeItem'> = localStorage): void {
  for (const key of LEGACY_AUTH_STORAGE_KEYS) storage.removeItem(key);
}

/**
 * Session initialization order:
 *   1. authenticate (Keycloak redirects to login when there is no session),
 *   2. mirror the session into Pinia and subscribe to its lifecycle,
 *   3. load the authorization snapshot from the configured permission source.
 * Only then are the router and the rest of the application installed.
 */
export async function initializeSession(app: VueApp): Promise<void> {
  purgeLegacyAuthStorage();
  const auth = getAuthenticationService();
  const authStore = useAuthStore();
  const access = useAccessStore();

  const source = createApplicationPermissionSource(runtimeConfig.authMode, import.meta.env.VITE_DEMO_PERMISSIONS);
  const context = { getAccessToken: () => auth.getAccessToken(), getTokenClaims: () => auth.getTokenClaims() };
  let initialized = false;
  let ended = false;
  let revision: string | undefined;
  await auth.initialize(app, {
    onSessionChanged: (claims) => {
      if (ended) return;
      authStore.setSession(claims);
      if (!initialized || !source.revision) return;
      const next = source.revision(context);
      if (next === revision && access.status !== 'error') return;
      revision = next;
      access.reset();
      void access.ensureLoaded();
    },
    onSessionEnded: () => {
      ended = true;
      authStore.clearSession();
    }
  });
  if (ended) return;
  access.configure(source, context);
  revision = source.revision?.(context);
  initialized = true;
  // Never rejects: a failing source leaves the store in `error`, which denies.
  await access.ensureLoaded();
}

const defaultDependencies: BootstrapDependencies = {
  createVueApp: () => createApp(App),
  initializeSession,
  initialize: async () => undefined,
  registerPlugins: registerApplicationPlugins,
  mount: (app) => {
    app.mount('#app');
  }
};

export async function bootstrapApplication(overrides: Partial<BootstrapDependencies> = {}): Promise<VueApp> {
  const dependencies = { ...defaultDependencies, ...overrides };
  const app = dependencies.createVueApp();
  const pinia = createPinia();
  registerStatePlugin(app, pinia);

  await runApplicationInitialization(async () => {
    await dependencies.initializeSession(app);
    await dependencies.initialize();
  });

  dependencies.registerPlugins(app);
  dependencies.mount(app);
  return app;
}
