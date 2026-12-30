import { it, expect, vi, beforeEach } from 'vitest';
import { emptyRequest, prepareApproval, registerApproval, parameterClient, modelsUrl, subjectsUrl } from './approvalRegistration';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const product = {
  facilityId: 54,
  contractId: 22,
  contractTitle: 'C',
  contractCode: '009',
  facilityCode: '300',
  currencyCode: 'IRR',
  title: 'F'
};
const selection = { product, account: { code: '0012' }, customer: { id: 5, externalRef: 43, name: 'A' } };
const draft = {
  ...emptyRequest(),
  credit: { ...emptyRequest().credit, personType: 'INDIVIDUAL', iranScore: '۶۱۰' },
  goods: {
    list: true,
    description: '',
    amount: undefined,
    rows: [{ goodsType: 'test', count: '۲', unit: '۱', goodsPrice: 175000, description: '' }]
  },
  requestNumber: '۱۲۳',
  requestId: '2',
  requestDate: '2026-03-05',
  numberOfDaysInYear: '365',
  requestAmount: 400000,
  approvalNumber: '۲۵',
  approvalTypeId: '5',
  approvalDate: '2026-03-06',
  validityGracePeriod: '30',
  decisionRefId: '11',
  committeeResultTypeId: '12',
  interestRate: '۱٫۵',
  month: '۶',
  approvalAmount: 350000,
  goalId: '10',
  sectionTypeId: '11',
  cityCode: '۰۲',
  subActivityId: '13',
  subject: { id: 14, code: '1', description: 'test' },
  interest: { code: '01', description: 'test' }
};
const signal = new AbortController().signal;
beforeEach(() => {
  vi.resetAllMocks();
  http.get.mockImplementation(async (url: string) => {
    if (url.endsWith('get-facility-info')) return { data: { facilityDTO: { ...product, instalmentFlag: true } } };
    if (url.endsWith('get-credit-risk-grade')) return { data: { grade: 'B2' } };
    if (url.endsWith('calculate-exp-date')) return { data: { expDate: '2026-04-05' } };
    return { data: { dueDate: '2026-09-10', loanDurationDay: 186 } };
  });
});
it('prepares a new request using business dates, external references and independent amounts without registering', async () => {
  const p = await prepareApproval(draft, selection, signal);
  expect(http.post).not.toHaveBeenCalled();
  expect(p).toMatchObject({
    customerId: 43,
    payeshInfoDTO: { isPayeshEnabled: false, payeshAccountsList: [] },
    requestNumber: 123,
    registerTemporary: false,
    goodsFlag: true,
    goodsDTOList: [{ goodsType: 'test', unit: 1, count: 2, goodsPrice: 175000, status: 'INSERTED' }],
    buildingDTO: { approvalAmount: 0 },
    requestInfoDTO: { facilityID: 54, contractCode: '009', contractId: 22, requestAmount: 400000, requestId: 2 },
    approvalDTO: {
      approvalNumber: 25,
      expirationDate: '2026-04-05 00:00:00.0',
      sap: { iranCreditRatingScore: 610, iranCreditRatingRating: 'B2' }
    },
    loanStepsAndOptionDTO: {
      approvalAmount: 350000,
      interestRate: 1.5,
      month: 6,
      loanDurationDay: 186,
      accountId: '0012',
      interestModelInContractCode: '01'
    },
    form281DTO: { cityCode: '02', goalId: 10 }
  });
  http.post.mockResolvedValueOnce({ data: { operationFlag: true, loanFileNumber: 456 } });
  await expect(registerApproval(p)).resolves.toBe('456');
  expect(http.post).toHaveBeenCalledWith('/api/v1/lending/approval/register-approval', p);
});
it('sends effective date only if selected and refuses ambiguous success', async () => {
  const p = await prepareApproval({ ...draft, isCreatedInEffectedDate: true, loanCreationEffectedDate: '2026-03-09' }, selection, signal);
  expect(http.get).toHaveBeenCalledWith(
    expect.stringContaining('calculate-loan-duration-day'),
    expect.objectContaining({
      params: expect.objectContaining({ loanCreationEffectedDate: '2026-03-09 00:00:00.0', isCreatedInEffectedDate: true })
    })
  );
  http.post.mockResolvedValue({ data: { operationFlag: true } });
  await expect(registerApproval(p)).rejects.toThrow();
  expect(http.post).toHaveBeenCalledTimes(1);
});
it.each([{ month: '' }, { requestAmount: 0 }, { requestNumber: '9007199254740993' }, { approvalDate: '2026-02-31' }, { interest: null }])(
  'blocks invalid draft %o before network',
  async (patch) => {
    await expect(prepareApproval({ ...draft, ...patch }, selection, signal)).rejects.toThrow();
    expect(http.get).not.toHaveBeenCalled();
  }
);
it('blocks unsupported products and invalid calculations', async () => {
  http.get.mockResolvedValueOnce({ data: { facilityDTO: { ...product, instalmentFlag: false } } });
  await expect(prepareApproval(draft, selection, signal)).rejects.toThrow();
  http.get.mockResolvedValueOnce({ data: { facilityDTO: { ...product, instalmentFlag: true } } }).mockResolvedValueOnce({ data: {} });
  await expect(prepareApproval(draft, selection, signal)).rejects.toThrow();
  expect(http.post).not.toHaveBeenCalled();
});
it('scopes ten-row lookups by contract and facility', async () => {
  await parameterClient(product, 'interest').get(modelsUrl, { params: { page: 3 } });
  expect(http.get).toHaveBeenCalledWith(
    modelsUrl,
    expect.objectContaining({ params: { contractId: 22, facilityId: 54, page: 3, size: 10 } })
  );
  await parameterClient(product, 'subject').get(subjectsUrl);
  expect(http.get).toHaveBeenCalledWith(subjectsUrl, expect.objectContaining({ params: { contractId: 22, page: 0, size: 10 } }));
});
it('maps a general murabaha transaction without stale rows or discounts', async () => {
  const p = { ...product, contractCode: '008' };
  http.get.mockResolvedValueOnce({ data: { facilityDTO: { ...p, instalmentFlag: true } } });
  const result = await prepareApproval(
    { ...draft, goods: { ...draft.goods, list: false, amount: 350000, description: 'test' } },
    { ...selection, product: p },
    signal
  );
  expect(result).toMatchObject({
    requestInfoDTO: { contractCode: '008' },
    goodsFlag: false,
    goodsDTOList: [],
    goodsDTO: { goodsPrice: 350000, description: 'test', bankShareDiscountPercent: 0, customerShareDiscountPercent: 0 }
  });
});
it('rejects inconsistent goods totals before any network request', async () => {
  await expect(prepareApproval({ ...draft, approvalAmount: 340000 }, selection, signal)).rejects.toThrow();
  expect(http.get).not.toHaveBeenCalled();
});
