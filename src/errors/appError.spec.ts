import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { normalizeAppError } from './appError';
import { RuntimeConfigurationError } from '@/config/schema';
import { dismissErrorToast, errorToast, showErrorToast, showResponseToast, showToast } from './errorToast';

const axiosError = (status?: number, code?: string, data?: unknown) =>
  new AxiosError(
    'request failed',
    code,
    { headers: {} } as never,
    {},
    status ? { status, statusText: '', headers: {}, config: { headers: {} } as never, data } : undefined
  );

describe('normalizeAppError', () => {
  it.each([
    [401, 'unauthenticated'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [422, 'validation'],
    [500, 'server']
  ])('maps HTTP %s to %s', (status, kind) => {
    expect(normalizeAppError(axiosError(status)).kind).toBe(kind);
  });

  it('keeps validation details but not arbitrary server payloads', () => {
    expect(normalizeAppError(axiosError(422, undefined, { field: 'required' })).details).toEqual({ field: 'required' });
    expect(normalizeAppError(axiosError(500, undefined, { secret: true })).details).toBeUndefined();
  });

  it('classifies runtime configuration failures as configuration, not initialization', () => {
    const error = new RuntimeConfigurationError('Missing required runtime configuration: VITE_X');
    expect(normalizeAppError(error, 'initialization')).toMatchObject({ kind: 'configuration', retryable: false });
  });

  it('distinguishes timeout and network failures', () => {
    expect(normalizeAppError(axiosError(undefined, 'ECONNABORTED'))).toMatchObject({ kind: 'timeout', retryable: true });
    expect(normalizeAppError(axiosError())).toMatchObject({ kind: 'network', retryable: true });
  });

  it('exposes backend status, code and safe message separately from the transport code', () => {
    expect(
      normalizeAppError(axiosError(401, 'ERR_BAD_REQUEST', { code: 'SESSION_EXPIRED', message: 'نشست به پایان رسید.' }))
    ).toMatchObject({
      status: 401,
      kind: 'unauthenticated',
      code: 'SESSION_EXPIRED',
      transportCode: 'ERR_BAD_REQUEST',
      message: 'نشست به پایان رسید.'
    });
  });

  it('uses a generic message for malformed payloads and preserves transport errors', () => {
    expect(normalizeAppError(axiosError(500, 'ERR_BAD_RESPONSE', { code: {}, message: 'x'.repeat(501) }))).toMatchObject({
      code: undefined,
      transportCode: 'ERR_BAD_RESPONSE',
      message: 'درخواست با خطا مواجه شد.'
    });
    expect(normalizeAppError(axiosError(undefined, 'ECONNABORTED')).transportCode).toBe('ECONNABORTED');
  });

  it('shows the normalized message only when explicitly requested', () => {
    dismissErrorToast();
    const result = showErrorToast(axiosError(409, undefined, { code: 'DUPLICATE', message: 'رکورد تکراری است.' }));
    expect(result).toMatchObject({ status: 409, code: 'DUPLICATE' });
    expect(errorToast.visible.value).toBe(true);
    expect(errorToast.message.value).toBe('رکورد تکراری است.');
    expect(errorToast.kind.value).toBe('error');
    dismissErrorToast();
    expect(errorToast.visible.value).toBe(false);
  });
});

describe('toast messages', () => {
  it('displays a valid success response message without changing its payload', () => {
    const response = { status: 200, data: { message: 'عملیات انجام شد.', data: { id: 1 } } };
    expect(showResponseToast(response)).toBe(true);
    expect(errorToast.message.value).toBe('عملیات انجام شد.');
    expect(errorToast.kind.value).toBe('success');
    expect(response.data.data.id).toBe(1);
  });

  it('ignores missing, unsafe and non-success response messages', () => {
    dismissErrorToast();
    expect(showResponseToast({ status: 204, data: null })).toBe(false);
    expect(showResponseToast({ status: 200, data: { message: 'x'.repeat(501) } })).toBe(false);
    expect(showResponseToast({ status: 400, data: { message: 'خطا' } })).toBe(false);
    expect(errorToast.visible.value).toBe(false);
  });

  it('supports custom text, type and resets the display for repeated notifications', () => {
    const previous = errorToast.sequence.value;
    showToast('تغییرات ذخیره شد.', 'success');
    showToast('لطفاً بررسی کنید.', 'warning');
    expect(errorToast.message.value).toBe('لطفاً بررسی کنید.');
    expect(errorToast.kind.value).toBe('warning');
    expect(errorToast.sequence.value).toBe(previous + 2);
    dismissErrorToast();
  });
});
