import axios from 'axios';
import { RuntimeConfigurationError } from '@/config/schema';
import { describeConfigurationError } from '@/config/diagnostics';
import { readResponseMessage } from './responseMessage';

export type AppErrorKind =
  | 'cancelled'
  | 'network'
  | 'timeout'
  | 'unauthenticated'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'configuration'
  | 'initialization'
  | 'unknown';

export interface AppError {
  kind: AppErrorKind;
  status?: number;
  code?: string;
  /** Axios transport code (e.g. ECONNABORTED), separate from the backend business code. */
  transportCode?: string;
  message: string;
  details?: unknown;
  cause?: unknown;
  retryable: boolean;
}

const statusKind = (status?: number): AppErrorKind => {
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status === 400 || status === 422) return 'validation';
  if (status && status >= 500) return 'server';
  return 'unknown';
};

function backendError(data: unknown): { code?: string; message?: string } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const record = data as Record<string, unknown>;
  const code = typeof record.code === 'string' && /^[A-Za-z0-9_.-]{1,100}$/.test(record.code) ? record.code : undefined;
  return { code, message: readResponseMessage(data) };
}

export function normalizeAppError(error: unknown, fallbackKind: AppErrorKind = 'unknown'): AppError {
  if (isAppError(error)) return error;
  if (
    axios.isCancel(error) ||
    (axios.isAxiosError(error) && error.code === 'ERR_CANCELED') ||
    (error instanceof Error && error.name === 'AbortError')
  )
    return { kind: 'cancelled', message: '', cause: error, retryable: false };
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const timeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
    const network = !error.response && !timeout;
    const kind = timeout ? 'timeout' : network ? 'network' : statusKind(status);
    const backend = error.response ? backendError(error.response.data) : {};
    return {
      kind,
      status,
      code: backend.code,
      transportCode: error.code,
      message: timeout
        ? 'مهلت درخواست به پایان رسید.'
        : network
          ? 'ارتباط با سرور برقرار نشد.'
          : (backend.message ?? 'درخواست با خطا مواجه شد.'),
      details: status === 400 || status === 422 ? error.response?.data : undefined,
      cause: error,
      retryable: timeout || network || kind === 'server'
    };
  }
  if (error instanceof RuntimeConfigurationError) {
    // A reload cannot fix invalid configuration, so it is never retryable.
    // Persian diagnostic: names the key in development, generic in production; never the value.
    const message = describeConfigurationError(error, { dev: Boolean(import.meta.env.DEV), mode: String(import.meta.env.MODE) });
    return { kind: 'configuration', message, cause: error, retryable: false };
  }
  return {
    kind: fallbackKind,
    message: error instanceof Error ? error.message : 'خطای ناشناخته‌ای رخ داد.',
    cause: error,
    retryable: false
  };
}

export function isAppError(value: unknown): value is AppError {
  return Boolean(value && typeof value === 'object' && 'kind' in value && 'message' in value && 'retryable' in value);
}
