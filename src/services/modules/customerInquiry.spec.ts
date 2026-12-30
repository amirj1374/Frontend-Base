import { it, expect, vi, beforeEach } from 'vitest';
import { customerInquiryClient } from './customerInquiry';
const http = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
beforeEach(() => vi.resetAllMocks());
const row = { loanFileNumber: 123, obligationNet: 0 };
it('uses the external customer reference and sends just the requested ten rows', async () => {
  http.get.mockResolvedValue({ data: { content: [row, row], page: { number: 2, totalElements: 22 } } });
  const client = customerInquiryClient('obligations', 742, 'X');
  const { data } = await client.get('/', { params: { page: 2, size: 35, externalRef: 501 } });
  expect(http.get).toHaveBeenCalledWith(
    '/api/v1/lending/loan/get-customer-obligations',
    expect.objectContaining({ params: { externalRef: 742, obligationType: 'X', page: 2, size: 10 } })
  );
  expect(data.content.map((r: { rowKey: number }) => r.rowKey)).toEqual([21, 22]);
  expect(data.page.totalElements).toBe(22);
});
it('omits loadType for all guarantees and preserves an explicit lifecycle', async () => {
  http.get.mockResolvedValue({ data: { content: [], page: { number: 0, totalElements: 0 } } });
  for (const code of ['', 'Z']) await customerInquiryClient('guarantees', 43, code).get('/');
  expect(http.get.mock.calls[0][0]).toBe('/api/v1/lending/loan/get-guarantees-information-by-customer');
  expect(http.get.mock.calls[0][1].params).toEqual({ externalRef: 43, page: 0, size: 10 });
  expect(http.get.mock.calls[1][1].params).toEqual({ externalRef: 43, page: 0, size: 10, loadType: 'Z' });
});
it('never sends an unscoped or invalid inquiry and rejects legacy envelopes', async () => {
  expect(() => customerInquiryClient('guarantees', 0, '')).toThrow();
  expect(() => customerInquiryClient('obligations', 52, '')).toThrow();
  expect(() => customerInquiryClient('obligations', 52, 'XY')).toThrow();
  expect(http.get).not.toHaveBeenCalled();
  http.get.mockResolvedValue({ data: { obligationsInfo: [row] } });
  await expect(customerInquiryClient('obligations', 52, 'X').get('/')).rejects.toThrow();
});
it('does not pass the full card number to the table', async () => {
  http.get.mockResolvedValue({
    data: { content: [{ creditCardFileObligationInformation: { cardNumber: '000000001234' } }], page: { totalElements: 1 } }
  });
  const result = await customerInquiryClient('obligations', 43, 'X').get('/');
  expect(result.data.content[0].creditCardFileObligationInformation.cardNumber).toBe('•••• 1234');
});
