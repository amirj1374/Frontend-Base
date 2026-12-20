import type { App } from 'vue';

interface BootstrapModule {
  bootstrapApplication: () => Promise<App | unknown>;
}

/**
 * Starts the application and routes ANY startup failure to the fatal view.
 *
 * The bootstrap module is loaded dynamically on purpose: runtime configuration
 * is validated while its modules are evaluated (src/config/runtime.ts). With a
 * static import, an invalid `.env` would abort the whole module graph before
 * any error handler exists, leaving a blank page.
 */
export async function startApplication(
  loadBootstrap: () => Promise<BootstrapModule>,
  onFatal: (error: unknown) => unknown
): Promise<void> {
  try {
    const { bootstrapApplication } = await loadBootstrap();
    await bootstrapApplication();
  } catch (error) {
    await onFatal(error);
  }
}
