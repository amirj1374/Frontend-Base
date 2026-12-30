import { it, expect, vi, beforeEach } from 'vitest';
import { inquire, loadLedger } from './loanInquiry';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
beforeEach(() => vi.resetAllMocks());
const signal = new AbortController().signal;
const file = { loanFileNumber: 121, customerId: 84 };
it('loads the current approval explicitly by number', async () => {
  const approvalDTO = { approvalNumber: 14 };
  http.post.mockResolvedValue({ data: { approvalDTO } });
  await expect(inquire('approval', file, signal)).resolves.toEqual({ approvalDTO });
  expect(http.post).toHaveBeenCalledWith(
    '/api/v1/lending/approval/get-approval-info',
    { loanFileNumber: 121, byHistoryFlag: false },
    { signal }
  );
});
it('sends a loan reference, not a request reference', async () => {
  http.get.mockResolvedValue({ data: { loanFileDTO: file } });
  await expect(inquire('loan', file, signal)).resolves.toEqual(file);
  expect(http.get).toHaveBeenCalledWith('/api/v1/lending/loan/load-loan-file-info-msg', {
    params: { referenceNumber: 121, requestFlag: false, isLC: false },
    signal
  });
  http.get.mockResolvedValue({ data: { ledgerList: [], loanFileDTO: file } });
  await expect(loadLedger(file, signal)).resolves.toMatchObject({ ledgerList: [] });
  expect(http.get).toHaveBeenLastCalledWith('/api/v1/lending/loanfile/get-ledger-info-for-loan', {
    params: { loanFileNumber: 121, byHistoryFlag: false },
    signal
  });
});
it('rejects empty success envelopes and mismatched records', async () => {
  http.post.mockResolvedValue({ data: { currentBusinessDate: '2026-11-02' } });
  await expect(inquire('approval', file, signal)).rejects.toThrow();
  http.get.mockResolvedValue({ data: { loanFileDTO: { loanFileNumber: 123 }, ledgerList: [] } });
  await expect(inquire('loan', file, signal)).rejects.toThrow();
  await expect(loadLedger(file, signal)).rejects.toThrow();
  await expect(inquire('loan', { loanFileNumber: 0 }, signal)).rejects.toThrow();
  expect(http.get).toHaveBeenCalledTimes(2);
});
