import type { App } from 'vue';
import { normalizeAppError, type AppError } from './appError';

/**
 * Application-wide runtime error handling.
 *
 * Startup failures are handled by `mountFatalError` (main.ts). This module
 * covers errors that happen AFTER the app is mounted:
 *   - Vue component/lifecycle/watcher errors (`app.config.errorHandler`),
 *   - unhandled promise rejections and uncaught errors on `window`,
 *   - router navigation errors, including stale lazy chunks after a deploy.
 *
 * Every error is normalized to an `AppError` and passed to an `ErrorReporter`.
 * The default reporter logs to the console; an observability backend can be
 * plugged in by providing another reporter (none is configured today).
 */

export type ErrorSource = 'vue' | 'unhandledrejection' | 'window' | 'router';

export interface ErrorContext {
  source: ErrorSource;
  /** Vue lifecycle hook / render info, or `chunk-load` for stale chunks. */
  info?: string;
}

export interface ErrorReporter {
  report(error: AppError, context: ErrorContext): void;
}

export interface ConsoleReporterOptions {
  /**
   * Also log the original error. Development only: an AxiosError cause carries
   * request headers, including the bearer token.
   */
  includeCause: boolean;
}

export function createConsoleReporter(options: ConsoleReporterOptions): ErrorReporter {
  return {
    report(error, context) {
      // Backend messages are intended for the user and may contain business data.
      const summary = {
        ...context,
        kind: error.kind,
        status: error.status,
        code: error.code,
        ...(error.status ? {} : { message: error.message })
      };
      // The console is this reporter's sink by design.
      // eslint-disable-next-line no-console
      if (options.includeCause) console.error('[app-error]', summary, error.cause);
      // eslint-disable-next-line no-console
      else console.error('[app-error]', summary);
    }
  };
}

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /Importing a module script failed/i
];

/** True for the browser errors raised when a lazily imported chunk no longer exists (e.g. after a deploy). */
export function isChunkLoadError(error: unknown): boolean {
  return error instanceof Error && CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(error.message));
}

interface RouterLike {
  onError(handler: (error: unknown) => void): () => void;
}

type ReloadStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface GlobalErrorHandlerOptions {
  reporter?: ErrorReporter;
  router?: RouterLike;
  /** Where window-level events are observed. Defaults to `window`. */
  target?: EventTarget;
  reload?: () => void;
  storage?: ReloadStorage;
  now?: () => number;
}

const CHUNK_RELOAD_KEY = 'app:chunk-reload-at';
/** A second chunk failure within this window means reloading did not help: report instead of looping. */
const CHUNK_RELOAD_WINDOW_MS = 60_000;

const safeStorage = (): ReloadStorage | undefined => {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
};

/**
 * Installs the global handlers and returns a function that removes the window
 * listeners and router hook (used by tests).
 */
export function installGlobalErrorHandlers(app: App, options: GlobalErrorHandlerOptions = {}): () => void {
  const reporter = options.reporter ?? createConsoleReporter({ includeCause: import.meta.env.DEV });
  const target = options.target ?? window;
  const reload = options.reload ?? (() => window.location.reload());
  const storage = options.storage ?? safeStorage();
  const now = options.now ?? Date.now;

  // A broken reporter must never turn one error into a crash loop.
  const report = (error: unknown, context: ErrorContext) => {
    try {
      const normalized = normalizeAppError(error);
      if (normalized.kind !== 'cancelled') reporter.report(normalized, context);
    } catch {
      /* reporting is best-effort */
    }
  };

  app.config.errorHandler = (error, _instance, info) => report(error, { source: 'vue', info });

  const onRejection = (event: Event) => report((event as PromiseRejectionEvent).reason, { source: 'unhandledrejection' });
  // Resource load failures (img/script tags) dispatch `error` without an error object; the browser already logs them.
  const onWindowError = (event: Event) => {
    const { error } = event as ErrorEvent;
    if (error !== undefined && error !== null) report(error, { source: 'window' });
  };
  target.addEventListener('unhandledrejection', onRejection);
  target.addEventListener('error', onWindowError);

  const removeRouterHook = options.router?.onError((error) => {
    if (!isChunkLoadError(error)) {
      report(error, { source: 'router' });
      return;
    }
    const previous = storage?.getItem(CHUNK_RELOAD_KEY);
    const reloadedRecently = previous !== null && previous !== undefined && now() - Number(previous) <= CHUNK_RELOAD_WINDOW_MS;
    if (storage && !reloadedRecently) {
      storage.setItem(CHUNK_RELOAD_KEY, String(now()));
      reload();
      return;
    }
    report(error, { source: 'router', info: 'chunk-load' });
  });

  return () => {
    target.removeEventListener('unhandledrejection', onRejection);
    target.removeEventListener('error', onWindowError);
    removeRouterHook?.();
  };
}
