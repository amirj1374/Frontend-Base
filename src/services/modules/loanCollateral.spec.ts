import { beforeEach, expect, it, vi } from 'vitest';
import { searchCustomer } from './approval';
import {
  blankInstrument,
  registration,
  createPledge,
  getOwnerList,
  getFile,
  getRate,
  getPledge,
  allocation,
  changes,
  preview,
  assign,
  tableClient,
  assignedUrl
} from './loanCollateral';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const owner = { id: 6, externalRef: 43, name: 'A' },
  type = { id: 99, collateralTypeCode: 1, description: 'B' },
  signal = new AbortController().signal;
const pledge = { collateralCode: 91, collateralType: 37, totalAmount: 101, remainMortgagedAmount: 51, currencyCode: 'IRR' };
beforeEach(() => vi.resetAllMocks());
it('uses external owner and both type keys, rounds to rials and keeps the receipt', async () => {
  http.get.mockResolvedValueOnce({ data: { customerName: 'A', customerId: 6 } }).mockResolvedValueOnce({ data: { maxAbleToMortgage: 50 } });
  expect(await searchCustomer(43, signal, true)).toEqual({ blocked: false, customer: owner });
  const rate = await getRate(type, signal);
  expect(http.get).toHaveBeenLastCalledWith(expect.stringContaining('load-max-able'), { params: { collateralTypeCode: 1 }, signal });
  const payload = registration(owner, type, 101, rate, ' X ', '2026-03-03', {
    ...blankInstrument(),
    letter: 'A',
    series: '۲',
    first: '۳',
    last: '۳',
    price: 101,
    demand: false
  });
  expect(payload.collateralDTO).toMatchObject({
    promissoryNoteDTO: { numericSerial: 2, count: 1, onDemand: false },
    customerId: 43,
    collateralTypeID: 99,
    collateralTypeCode: 1,
    totalAmount: 101,
    ableToMortgageAmount: 51,
    dueDate: '2026-03-03 00:00:00.0',
    description: 'X'
  });
  http.post.mockResolvedValueOnce({ data: { collateralCode: 91, registerVoucherForCreateCollateralList: ['V'] } });
  expect(await createPledge(payload)).toMatchObject({ code: 91, vouchers: ['V'] });
  expect(http.post).toHaveBeenCalledTimes(1);
  expect(() => registration(owner, type, 0, rate, '', '', blankInstrument())).toThrow();
});
it('loads the checked loan and owner, rejects unsupported currencies and stale collateral', async () => {
  http.get
    .mockResolvedValueOnce({ data: { loanFileInfoDTO: { currencyCode: 'IRR' } } })
    .mockResolvedValueOnce({ data: { customerCollateralDTOList: [pledge] } })
    .mockResolvedValueOnce({ data: { customerCollateralDTO: pledge } })
    .mockResolvedValueOnce({ data: { loanFileInfoDTO: { currencyCode: 'USD' } } });
  await getFile(8, signal);
  expect(http.get).toHaveBeenCalledWith(expect.stringContaining('get-loan-info'), {
    params: { loanFileNumber: 8, isLC: false, checkFileStatus: true, computeApprovalAmount: true, collateralCode: 0 },
    signal
  });
  expect(await getOwnerList(8, owner, signal)).toEqual([pledge]);
  expect(http.get).toHaveBeenLastCalledWith(expect.any(String), {
    params: { loanFileNumber: 8, customerId: 43, checkShareAllocation: false },
    signal
  });
  await expect(getPledge(8, 92, signal)).rejects.toThrow();
  await expect(getFile(9, signal)).rejects.toThrow();
});
it('pages by file with ten rows', async () => {
  http.get.mockResolvedValue({ data: { content: [] } });
  await tableClient(assignedUrl, 8).get(assignedUrl, { params: { page: 2, size: 45 } });
  expect(http.get).toHaveBeenCalledWith(assignedUrl, expect.objectContaining({ params: { loanFileNumber: 8, page: 2, size: 10 } }));
});
it('distinguishes preview from insertion and rejects repeated or excessive amounts', async () => {
  const rows = [allocation(pledge, 51, [])];
  expect(() => allocation(pledge, 1, rows)).toThrow();
  expect(() => allocation(pledge, 52, [])).toThrow();
  expect(() => changes(8, [])).toThrow();
  const body = changes(8, rows);
  expect(body).toEqual({
    loanFileNumber: 8,
    loanCollateralRecordDTOList: [{ collateralCode: 91, collateralType: 37, assignedValue: 51 }],
    removeLoanCollateralRecordDTOList: []
  });
  http.post
    .mockResolvedValueOnce({ data: { operationFlag: true, calculateRemainAmountToLoan: 0 } })
    .mockResolvedValueOnce({ data: { calculateRemainAmountToLoan: 0, voucherNumbers: ['1'] } })
    .mockResolvedValueOnce({ data: { message: 'unknown' } })
    .mockResolvedValueOnce({ data: { SepamFlag: true } });
  expect(await preview(body)).toBe(0);
  expect(http.post).toHaveBeenCalledTimes(1);
  expect(http.post).toHaveBeenLastCalledWith(
    expect.stringContaining('for-compute-remain'),
    { ...body, calculateRemainAmountForAdjustment: false },
    { authRetryPolicy: 'never' }
  );
  expect(await assign(body)).toMatchObject({ remaining: 0, vouchers: ['1'] });
  expect(http.post).toHaveBeenLastCalledWith(
    expect.stringContaining('insert-collateral'),
    { ...body, computeCommission: false },
    { authRetryPolicy: 'never' }
  );
  await expect(assign(body)).rejects.toThrow();
  expect(await assign(body)).toMatchObject({ sepam: true });
});
it('requires matching specialized data before registration', () => {
  const contract = { ...blankInstrument(), number: 'N', subject: 'S', date: '2026-02-02', days: '۳' };
  expect(registration(owner, { ...type, collateralTypeCode: 10 }, 10, 80, '', '', contract).collateralDTO).toMatchObject({
    enforceableInternalContractDTO: { contractNumber: 'N', dueDateDay: 3 }
  });
  expect(() => registration(owner, { ...type, collateralTypeCode: 11 }, 10, 80, '', '', contract)).toThrow();
  expect(() => registration(owner, type, 10, 80, '', '', contract)).toThrow();
});
