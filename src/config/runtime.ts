import { createRuntimeConfig, type RuntimeEnvironment } from './schema';

export * from './schema';

/**
 * The application's validated configuration for the current build mode.
 * Values come from the Vite mode file selected at build time (`.env.<mode>`);
 * see docs/development/ENVIRONMENTS.md.
 */
const moduleEnvironment: RuntimeEnvironment = import.meta.env.TEST
  ? {
      ...import.meta.env,
      VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost',
      VITE_AUTH_MODE: import.meta.env.VITE_AUTH_MODE ?? 'demo'
    }
  : import.meta.env;

export const runtimeConfig = createRuntimeConfig(moduleEnvironment);

export default runtimeConfig;
