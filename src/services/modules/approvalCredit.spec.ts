import { it, expect, vi, beforeEach } from 'vitest';
import { emptyCredit, emptyPayesh, payeshPayload, resolveCredit } from './approvalCredit';
const http = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
beforeEach(() => vi.resetAllMocks());
const signal = new AbortController().signal;
it('uses the core Iran rating and keeps SAP independent', async () => {
  http.get.mockResolvedValue({ data: { grade: 'C1' } });
  const result = await resolveCredit(
    { ...emptyCredit(), personType: 'LEGAL', iranScore: '۵۲۴', sapScore: '۲٫۵', sapRating: 'A', independent: 'B' },
    signal
  );
  expect(http.get).toHaveBeenCalledWith('/api/v1/lending/general/get-credit-risk-grade', {
    params: { personType: 'LEGAL', score: 524 },
    signal
  });
  expect(result).toEqual({
    iranCreditRatingScore: 524,
    iranCreditRatingRating: 'C1',
    sapScore: 2.5,
    sapRating: 'A',
    independentInstitutionsRating: 'B'
  });
});
it('prevents review on missing grades, unknown person types or non-integer Iran scores', async () => {
  const input = { ...emptyCredit(), personType: 'INDIVIDUAL', iranScore: '۱۲۳' };
  await expect(resolveCredit({ ...input, personType: '' }, signal)).rejects.toThrow();
  await expect(resolveCredit({ ...input, iranScore: '12.3' }, signal)).rejects.toThrow();
  expect(http.get).not.toHaveBeenCalled();
  http.get.mockResolvedValue({ data: { grade: ' ' } });
  await expect(resolveCredit(input, signal)).rejects.toThrow();
});
it('keeps account zeros, sends full core dates and strips disabled monitoring values', () => {
  const p = { ...emptyPayesh(), enabled: true, account: { code: '0012' }, start: '2026-03-01', end: '2026-04-01', code: '91' };
  expect(payeshPayload(p)).toEqual({
    isPayeshEnabled: true,
    accountID: '0012',
    payeshAccountsList: [{ accountID: '0012' }],
    startDate: '2026-03-01 00:00:00.0',
    endDate: '2026-04-01 00:00:00.0',
    payeshRequestCode: '91'
  });
  expect(payeshPayload({ ...p, enabled: false })).toEqual({ isPayeshEnabled: false, payeshAccountsList: [] });
  expect(() => payeshPayload({ ...p, end: '2026-02-29' })).toThrow();
  expect(() => payeshPayload({ ...p, end: '2026-02-01' })).toThrow();
  expect(() => payeshPayload({ ...p, account: null })).toThrow();
});
