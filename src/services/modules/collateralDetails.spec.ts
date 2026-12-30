import { beforeEach, expect, it, vi } from 'vitest';
import { blankInstrument, registration, instrumentKind } from './loanCollateral';
import { depositAccount } from './depositCollateral';
import { calculated, mortgage, type SpecialistDraft, type Values } from './collateralDetails';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
beforeEach(() => vi.resetAllMocks());
const owner = { id: 1, externalRef: 43, name: 'A' };
function build(code: number, values: Values, total = 201, deposit?: SpecialistDraft['deposit']) {
  return registration(owner, { id: 5, collateralTypeCode: code, description: 'Z' }, total, 50, '', '', blankInstrument(), {
    values,
    deposit
  }).collateralDTO;
}
const expert = { evaluationDate: '2026-03-01', expertValue: 201 };
it('keeps the original wire spelling of the plaque, appraisal and amount and drops unrelated keys', () => {
  const values = { ...expert, registrationPlauqeNumber: '001', estateAddress: 'A', bnkGuarNo: '9' };
  const dto = build(210, values);
  expect(dto).toMatchObject({
    customerId: 43,
    collateralTypeID: 5,
    collateralTypeCode: 210,
    ableToMortgageAmount: 101,
    estateDTO: { registrationPlauqeNumber: '001', estateAddress: 'A' },
    collateralExpertEvaluationDTOList: [{ evaluationDate: '2026-03-01 00:00:00.0', expertValue: 201 }]
  });
  expect(dto).not.toHaveProperty('bnkGuarCollateralDTO');
  expect(dto).not.toHaveProperty('estateDTO.bnkGuarNo');
  expect(() => build(16, values, 100)).toThrow();
  expect(() => build(271, { ...values, evaluationDate: '2026-02-31' })).toThrow();
  expect(build(170, { ...expert, machinarySpec: 'M' })).toHaveProperty('bondedGoodsMachinaryDTO.machinarySpec', 'M');
  expect(
    build(150, {
      ...expert,
      contractNumber: '1',
      contractDate: '2026-01-11',
      contractSubject: 'X',
      contractTerm: '۱۲',
      estateNumber: 'E',
      estateAddress: 'A',
      thirdPartyName: 'N',
      thirdPartySpecification: 'S'
    })
  ).toHaveProperty('tripartiteContractEconomyZoneDTO.contractTerm', 12);
});
it('sends the bank code and guarantee type id separately and checks date ordering and unsafe numbers', () => {
  const values = { issueBankCode: '۱۲', guaranteeTypeId: '۳', bnkGuarNo: '۴۵۶', bnkGuarIssueDate: '2026-01-02', dueDate: '2026-05-04' };
  expect(build(9, values)).toMatchObject({
    bnkGuarCollateralDTO: { issueBankCode: 12, guaranteeTypeId: 3, bnkGuarNo: 456, dueDate: '2026-05-04 00:00:00.0' }
  });
  expect(() => build(42, { ...values, dueDate: '2025-01-01' })).toThrow();
  expect(() => build(341, { ...values, bnkGuarNo: '9999999999999999999' })).toThrow();
});
it('requires account inquiry, keeps leading zeroes, and rejects blocking more than available', async () => {
  http.get.mockImplementation(async (url: string) => ({
    data: url.includes('business-date')
      ? { currentBusinessDate: '2026-03-02 00:00:00.0' }
      : { collateralAcountInfoDTO: { ownerName: 'A', currencyCode: 'IRR', currentBookBalance: 250, sumBlockedAmount: 49 } }
  }));
  const signal = new AbortController().signal;
  const account = await depositAccount('۰۰۱۲', signal);
  expect(http.get).toHaveBeenCalledWith(expect.stringContaining('get-account-info-msg'), { params: { externalRef: '0012' }, signal });
  const values = { blockedAmount: 201, letterNumberBlocking: '002', letterDateBlocking: '2026-02-01' };
  expect(build(11, values, 201, account)).toMatchObject({
    depositInvestmentDTO: { externalRef: '0012', blockedAmount: 201, blockedDate: '2026-03-02 00:00:00.0', letterNumberBlocking: '002' }
  });
  expect(() => build(270, values)).toThrow();
  expect(() => build(260, { ...values, blockedAmount: 202 }, 202, account)).toThrow();
  expect(http.post).not.toHaveBeenCalled();
});
it('uses inclusive bond ranges and exact share values', () => {
  const values = {
    serialFrom: '۵',
    serialTo: '۷',
    amount: 67,
    title: 'T',
    year: '1405',
    turn: '1',
    dueDate: '2027-01-01',
    publisher: 'P',
    guarantorOrganization: '9'
  };
  expect(calculated('bonds', { values })).toBe(201);
  expect(build(5, values)).toHaveProperty('sharesBondsDTO.count', 3);
  expect(() => build(5, { ...values, serialTo: '4' })).toThrow();
  expect(
    build(6, {
      pricePerShare: 67,
      stocksCount: '3',
      proxyFormNumber: '1',
      proxyFormDate: '2026-01-01',
      organizationCode: '1',
      organizationName: 'A',
      registrationCode: 'X',
      registrationOffice: 'Z',
      certificateOfDepositNumber: '1',
      shareholderCode: 'Q'
    })
  ).toHaveProperty('stocksInBourceDTO.mortgagePricePerShare', 34);
  expect(mortgage(1000, 33.35)).toBe(334);
});
it('preserves generic maturity and refuses unverified or inquiry-dependent types', () => {
  expect(build(131, { dueDate: '2026-07-01' })).toHaveProperty('dueDate', '2026-07-01 00:00:00.0');
  expect(build(320, { dueDate: '2026-07-01', chequeSerialNumber: '123' })).toHaveProperty('chequeSerialNumber', '123');
  for (const code of [15, 111, 112, 300, 999]) {
    expect(instrumentKind(code)).toBeNull();
    expect(() => build(code, { dueDate: '2026-03-01' })).toThrow();
  }
});
