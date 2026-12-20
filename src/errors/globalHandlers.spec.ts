import { AxiosError } from 'axios';
import { createApp, defineComponent, h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createConsoleReporter, installGlobalErrorHandlers, isChunkLoadError, type ErrorReporter } from './globalHandlers';

const recordingReporter = () => ({ report: vi.fn<ErrorReporter['report']>() });

const routerStub = () => {
  let handler: ((error: unknown) => void) | undefined;
  return {
    onError: vi.fn((fn: (error: unknown) => void) => {
      handler = fn;
      return () => (handler = undefined);
    }),
    fail: (error: unknown) => handler?.(error)
  };
};

const memoryStorage = (): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key)
  };
};

afterEach(() => vi.restoreAllMocks());

describe('installGlobalErrorHandlers', () => {
  it('reports Vue component errors as normalized AppErrors without rethrowing', () => {
    const reporter = recordingReporter();
    const app = createApp(defineComponent({ render: () => h('div') }));
    installGlobalErrorHandlers(app, { reporter, target: new EventTarget() });

    app.config.errorHandler!(new Error('render failed'), null, 'render function');

    expect(reporter.report).toHaveBeenCalledWith(expect.objectContaining({ kind: 'unknown', message: 'render failed' }), {
      source: 'vue',
      info: 'render function'
    });
  });

  it('reports unhandled promise rejections', () => {
    const reporter = recordingReporter();
    const target = new EventTarget();
    installGlobalErrorHandlers(createApp({}), { reporter, target });

    target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new AxiosError('x', 'ERR_NETWORK') }));

    expect(reporter.report).toHaveBeenCalledWith(expect.objectContaining({ kind: 'network' }), { source: 'unhandledrejection' });
  });

  it('reports uncaught window errors that carry an error object, ignoring resource load events', () => {
    const reporter = recordingReporter();
    const target = new EventTarget();
    installGlobalErrorHandlers(createApp({}), { reporter, target });

    target.dispatchEvent(Object.assign(new Event('error'), { error: new TypeError('boom') }));
    target.dispatchEvent(new Event('error'));

    expect(reporter.report).toHaveBeenCalledTimes(1);
    expect(reporter.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }), { source: 'window' });
  });

  it('reloads once when a lazy route chunk fails to load, then only reports', () => {
    const reporter = recordingReporter();
    const router = routerStub();
    const reload = vi.fn();
    const storage = memoryStorage();
    installGlobalErrorHandlers(createApp({}), { reporter, router, target: new EventTarget(), reload, storage, now: () => 1000 });

    const chunkError = new TypeError('Failed to fetch dynamically imported module: /assets/Page-abc.js');
    router.fail(chunkError);
    expect(reload).toHaveBeenCalledTimes(1);

    router.fail(chunkError);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reporter.report).toHaveBeenCalledWith(expect.objectContaining({ message: chunkError.message }), {
      source: 'router',
      info: 'chunk-load'
    });
  });

  it('reports non-chunk router errors without reloading', () => {
    const reporter = recordingReporter();
    const router = routerStub();
    const reload = vi.fn();
    installGlobalErrorHandlers(createApp({}), { reporter, router, target: new EventTarget(), reload, storage: memoryStorage() });

    router.fail(new Error('guard exploded'));
    expect(reload).not.toHaveBeenCalled();
    expect(reporter.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'guard exploded' }), { source: 'router' });
  });

  it('never lets a failing reporter break the handler', () => {
    const app = createApp({});
    installGlobalErrorHandlers(app, {
      reporter: {
        report: () => {
          throw new Error('sink down');
        }
      },
      target: new EventTarget()
    });
    expect(() => app.config.errorHandler!(new Error('x'), null, 'setup')).not.toThrow();
  });

  it('removes window listeners on uninstall', () => {
    const reporter = recordingReporter();
    const target = new EventTarget();
    const uninstall = installGlobalErrorHandlers(createApp({}), { reporter, target });
    uninstall();
    target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('late') }));
    expect(reporter.report).not.toHaveBeenCalled();
  });
});

describe('isChunkLoadError', () => {
  it.each([
    'Failed to fetch dynamically imported module: /a.js',
    'Importing a module script failed.',
    'error loading dynamically imported module'
  ])('detects "%s"', (message) => {
    expect(isChunkLoadError(new TypeError(message))).toBe(true);
  });

  it('ignores unrelated errors', () => {
    expect(isChunkLoadError(new Error('boom'))).toBe(false);
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false);
  });
});

describe('createConsoleReporter', () => {
  const bearerError = () => {
    const cause = new AxiosError('fail', 'ERR_BAD_RESPONSE', { headers: { Authorization: 'Bearer secret-token' } } as never);
    return { kind: 'server' as const, status: 500, code: 'ERR_BAD_RESPONSE', message: 'درخواست با خطا مواجه شد.', cause, retryable: true };
  };

  it('in production logs only kind/status/code/message, never the cause (may hold tokens)', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    createConsoleReporter({ includeCause: false }).report(bearerError(), { source: 'vue', info: 'setup' });
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret-token');
    expect(log.mock.calls[0]).toEqual([
      '[app-error]',
      { source: 'vue', info: 'setup', kind: 'server', status: 500, code: 'ERR_BAD_RESPONSE', message: 'درخواست با خطا مواجه شد.' }
    ]);
  });

  it('in development additionally logs the cause for debugging', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = bearerError();
    createConsoleReporter({ includeCause: true }).report(error, { source: 'vue' });
    expect(log.mock.calls[0]).toContain(error.cause);
  });
});
