import axios from 'axios';
import { emptyCredit, emptyPayesh, payeshPayload, resolveCredit } from './approvalCredit';
import http from '@/services/axiosInstance';
import { PAGE_SIZE } from '@/config/pagination';
import { messages } from '@/messages';
import { dateForCore, digits } from '@/forms/facility';
import { emptyGoods, goodsPayload } from './approvalGoods';
import { showFacility, isMurabaha, factoringCode } from './facility';
import { asNumber, type Customer, type ProductSelection, type Account } from './approval';

const root = '/api/v1/lending/approval/';
const m = messages.registration;
export const subjectsUrl = root + 'get-subject-list-for-contract';
export const modelsUrl = root + 'get-interest-models-in-contract';
export interface Parameter {
  id?: number;
  code: string;
  description: string;
}
export function parameterClient(product: ProductSelection, kind: 'subject' | 'interest') {
  const { contractId, facilityId } = product;
  return axios.create({
    adapter(config) {
      return http.get(kind === 'subject' ? subjectsUrl : modelsUrl, {
        params: { contractId, ...(kind === 'interest' ? { facilityId } : {}), page: config.params?.page ?? 0, size: PAGE_SIZE },
        signal: config.signal
      });
    }
  });
}

export function emptyRequest() {
  return {
    credit: emptyCredit(),
    payesh: emptyPayesh(),
    goods: emptyGoods(),
    requestNumber: '',
    requestDate: '',
    requestId: '',
    requestAmount: undefined as number | undefined,
    description: '',
    numberOfDaysInYear: '',
    isCreatedInEffectedDate: false,
    loanCreationEffectedDate: '',
    approvalNumber: '',
    approvalDate: '',
    approvalTypeId: '',
    decisionRefId: '',
    committeeResultTypeId: '',
    validityGracePeriod: '',
    approvalDesc: '',
    approvalAmount: undefined as number | undefined,
    interestRate: '',
    year: '',
    month: '',
    day: '',
    subject: null as Parameter | null,
    interest: null as Parameter | null,
    sectionTypeId: '',
    sectionTypeDesc: '',
    goalId: '',
    goalDesc: '',
    cityCode: '',
    subActivityId: '',
    ghTypeId: '',
    usingTypeId: ''
  };
}
export type RequestDraft = ReturnType<typeof emptyRequest>;
export interface Selection {
  customer: Customer;
  product: ProductSelection;
  account: Account;
}
function positive(value: unknown) {
  const n = asNumber(value);
  if (n === null) throw Error(m.invalid);
  return n;
}
function date(value: unknown) {
  const day = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day)
    throw Error(m.invalid);
  return day;
}
function durationPart(value: string) {
  const v = digits(value);
  if (!v || /^0+$/.test(v)) return 0;
  const n = positive(v);
  if (n > 2147483647) throw Error(m.invalid);
  return n;
}
export async function prepareApproval(d: RequestDraft, selection: Selection, signal: AbortSignal) {
  const { customer, product, account } = selection;
  const { contractId, contractCode, facilityId, currencyCode } = product;
  const year = durationPart(d.year),
    month = durationPart(d.month),
    day = durationPart(d.day);
  const interestRate = Number(digits(d.interestRate));
  const method = digits(d.interest?.code);
  if (
    !(year || month || day) ||
    !/^\d+$/.test(method) ||
    !/^\d+(\.\d+)?$/.test(digits(d.interestRate)) ||
    !Number.isFinite(interestRate) ||
    !account.code?.trim()
  )
    throw Error(m.invalid);
  const approvalDate = dateForCore(date(d.approvalDate));
  const validityGracePeriod = positive(d.validityGracePeriod);
  const effective = {
    isCreatedInEffectedDate: d.isCreatedInEffectedDate,
    loanCreationEffectedDate: d.isCreatedInEffectedDate ? dateForCore(date(d.loanCreationEffectedDate)) : undefined
  };
  const requestInfoDTO = {
    requestDate: dateForCore(date(d.requestDate)),
    requestId: positive(d.requestId),
    requestAmount: positive(d.requestAmount),
    numberOfDaysInYear: positive(d.numberOfDaysInYear),
    description: d.description?.trim(),
    contractId,
    contractCode,
    facilityID: facilityId,
    currencyCode,
    isCoLoan: false,
    ...effective
  };
  const approvalAmount = positive(d.approvalAmount);
  const goods = isMurabaha(contractCode)
    ? goodsPayload(d.goods, approvalAmount)
    : { goodsFlag: false, invoiceFlag: false, goodsDTO: undefined, goodsDTOList: [] };
  const form281DTO = {
    sectionTypeId: positive(d.sectionTypeId),
    sectionTypeDesc: d.sectionTypeDesc?.trim() || undefined,
    goalId: positive(d.goalId),
    goalDesc: d.goalDesc?.trim() || undefined,
    cityCode: digits(d.cityCode),
    subActivityId: positive(d.subActivityId),
    ghTypeId: d.ghTypeId ? positive(d.ghTypeId) : undefined,
    usingTypeId: d.usingTypeId ? positive(d.usingTypeId) : undefined,
    useInCountryFlag: true,
    useInCountryAmount: approvalAmount,
    exportFlag: false,
    importFlag: false
  };
  const approval = {
    approvalNumber: positive(d.approvalNumber),
    approvalTypeId: positive(d.approvalTypeId),
    decisionRefId: positive(d.decisionRefId),
    committeeResultTypeId: positive(d.committeeResultTypeId),
    approvalDate,
    validityGracePeriod,
    approvalDesc: d.approvalDesc?.trim()
  };
  const requestNumber = positive(d.requestNumber);
  const subjectId = positive(d.subject?.id);
  if (currencyCode !== 'IRR' || contractCode === factoringCode) throw Error(m.unsupported);
  const payeshInfoDTO = payeshPayload(d.payesh);
  const facility = await showFacility(product.facilityCode);
  if (
    facility.facilityId !== facilityId ||
    facility.contractId !== contractId ||
    facility.contractCode !== contractCode ||
    facility.currencyCode !== currencyCode ||
    facility.activeFlag === false ||
    facility.instalmentFlag !== true ||
    facility.creditCardFlag ||
    facility.welfareCardFlag ||
    facility.fundsFlag ||
    facility.leasingFlag
  )
    throw Error(m.unsupported);
  if (
    (facility.amountMin != null && approvalAmount < facility.amountMin) ||
    (facility.amountMax != null && approvalAmount > facility.amountMax)
  )
    throw Error(m.limit);
  const [expiry, term, sap] = await Promise.all([
    http.get(root + 'calculate-exp-date', { params: { approvalDate, validityGracePeriod }, signal }),
    http.get(root + 'calculate-loan-duration-day', {
      params: { loanDurationYear: year, loanDurationMonth: month, loanDurationDay: day, ...effective },
      signal
    }),
    resolveCredit(d.credit, signal)
  ]);
  const expirationDate = dateForCore(date(expiry.data?.expDate));
  const contractDueDate = dateForCore(date(term.data?.dueDate));
  const loanDurationDay = positive(term.data?.loanDurationDay);
  // RegisterApproval resolves customer and account external references inside setGeneralFileObject.
  return {
    customerId: positive(customer.externalRef),
    requestNumber,
    registerTemporary: false,
    ...goods,
    requestInfoDTO,
    payeshInfoDTO,
    approvalDTO: { ...approval, expirationDate, sap },
    form281DTO,
    loanStepsAndOptionDTO: {
      subjectId,
      approvalAmount,
      interestRate,
      interestModelInContractCode: method,
      year,
      month,
      day,
      loanDurationDay,
      accountId: account.code,
      automaticRepaymentFlag: false,
      earlyPaymentFlag: false,
      preferentialRateFlag: false
    },
    installmentLoanStepsDTO: {
      sitDurationFlag: false,
      constructionPeriodFlag: false,
      advancedPaymentFlag: false,
      liabilityFlag: false,
      contractDueDate
    },
    buildingDTO: { approvalAmount: 0 },
    commonCustomerDTOList: [],
    collateralPredictionDTOList: [],
    paymentPredictionDTOList: [],
    deliveryGoodsDTOList: [],
    thirdCustomerAccountDTO: []
  };
}
export type PreparedApproval = Awaited<ReturnType<typeof prepareApproval>>;
export async function registerApproval(payload: PreparedApproval) {
  const { data } = await http.post(root + 'register-approval', payload);
  if (data?.operationFlag !== true || !asNumber(data.loanFileNumber)) throw Error(messages.lending.failed);
  return String(data.loanFileNumber);
}
