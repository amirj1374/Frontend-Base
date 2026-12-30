import { it, expect, vi, beforeEach } from 'vitest';
import { searchCustomer, loanClient, productClient, accountClient, accountsUrl, productsUrl, loansUrl } from './approval';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const signal = new AbortController().signal;
beforeEach(() => {
  vi.resetAllMocks();
  http.post.mockResolvedValue({ data: { content: [] } });
  http.get.mockResolvedValueOnce({ data: { customerName: 'A B', customerId: 6 } });
});
it('validates the internal id and preserves advisory messages', async () => {
  http.get.mockResolvedValue({ data: { validFlag: true, shahabCodeWarning: 'warning' } });
  expect(await searchCustomer(43, signal)).toEqual({
    blocked: false,
    customer: { id: 6, externalRef: 43, name: 'A B', warning: 'warning' }
  });
  expect(http.post).not.toHaveBeenCalled();
  expect(http.get).toHaveBeenNthCalledWith(1, expect.stringContaining('collateral/customer-name-get-by-id-msg'), {
    params: { customerCode: 43 },
    signal
  });
  expect(http.get).toHaveBeenCalledWith(expect.stringContaining('check-for-valid-customer'), {
    params: { customerId: 6, checkSuspects: true },
    signal
  });
});
it.each([{ validFlag: false }, { validFlag: true, stopOperation: true }])('blocks %o', async (data) => {
  http.get.mockResolvedValue({ data });
  expect(await searchCustomer(43, signal)).toEqual({ blocked: true });
});
it('rejects malformed lookups before customer validation', async () => {
  http.get
    .mockReset()
    .mockResolvedValueOnce({ data: { customerName: 'A' } })
    .mockResolvedValueOnce({ data: {} });
  await expect(searchCustomer(33, signal)).rejects.toThrow();
  expect(await searchCustomer(43, signal)).toBeNull();
  expect(http.get).toHaveBeenCalledTimes(2);
  expect(http.post).not.toHaveBeenCalled();
});
it('uses a long equality argument for loan numbers and paginates through the server', async () => {
  await loanClient.get(loansUrl, { params: { 'loanFileNumber.equals': '۱۲۳', page: 2 } });
  expect(http.post).toHaveBeenCalledWith(
    loansUrl,
    { arguments: [{ name: 'loanFileNumber', value: 123, valueType: 'long', operatorType: '=' }] },
    expect.objectContaining({ params: { page: 2, size: 10 } })
  );
  await expect(loanClient.get(loansUrl, { params: { loanFileNumber: 'x' } })).rejects.toThrow();
  expect(http.post).toHaveBeenCalledTimes(1);
});
it('limits products and scopes accounts to customer, contract, facility and currency', async () => {
  http.get.mockResolvedValue({ data: { content: [] } });
  await productClient(8).get(productsUrl);
  expect(http.get).toHaveBeenCalledWith(
    productsUrl,
    expect.objectContaining({ params: { contractId: 8, showFacility: false, activeFlag: true, page: 0, size: 10 } })
  );
  await accountClient(6, {
    contractId: 8,
    contractTitle: 'C',
    contractCode: '3',
    facilityId: 9,
    facilityCode: '4',
    title: 'F',
    currencyCode: 'IRR'
  }).get(accountsUrl, { params: { page: 1 } });
  expect(http.post).toHaveBeenCalledWith(
    accountsUrl,
    { customerId: 6, contractId: 8, facilityId: 9, currencyCode: 'IRR', coLoanCustomerList: [] },
    expect.objectContaining({ params: { page: 1, size: 10 } })
  );
});
