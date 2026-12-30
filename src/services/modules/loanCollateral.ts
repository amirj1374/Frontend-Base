import axios from 'axios';
import http from '@/services/axiosInstance';
import { PAGE_SIZE } from '@/config/pagination';
import { asNumber, type Customer } from './approval';
import { specialistDetails, blankSpecialist, mortgage, type InstrumentKind } from './collateralDetails';
import { messages } from '@/messages';
import { dateForCore, digits } from '@/forms/facility';

const base = '/api/v1/lending/collateral/';
import { lendingCollateralUrl as typesUrl } from './facility';
export { typesUrl };
export const assignedUrl = base + 'get-loan-collateral-info-by-loan-file-number-msg';
const m = messages.pledge;
export interface PledgeType {
  id: number;
  collateralTypeCode: number;
  description: string;
}
export interface Pledge {
  ableToMortgageAmount?: number;
  sheetPrice?: number;
  fromTotalTreasuryNumber?: number;
  toTotalTreasuryNumber?: number;
  alphabeticSerial?: string;
  numericSerial?: number;
  collateralCode: number;
  collateralType: number;
  collateralTypeTitle?: string;
  customerName?: string;
  remainMortgagedAmount: number;
  totalAmount: number;
  currencyCode?: string;
  qardahalssanaFlag?: boolean;
  gharzolhasanDTO?: unknown;
  contractInfoDTO?: unknown;
}
export interface FileInfo {
  customerName?: string;
  facilityTitle?: string;
  fileStatusTitle?: string;
  currencyCode?: string;
  approvalAmount?: number;
  collateralRemainCoverageAmount?: number;
}
export interface Receipt {
  code?: number;
  vouchers: string[];
  remaining?: number;
  sepam?: boolean;
  able?: number;
}
export function money(value?: number) {
  return value == null ? messages.common.unknown : value.toLocaleString('fa-IR');
}
function valid(value: unknown): asserts value {
  if (!value) throw Error(messages.lending.invalid);
}
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER;
}
export function tableClient(url: string, loanFileNumber?: number) {
  return axios.create({
    adapter: (config) =>
      http.get(url, {
        params: { ...(loanFileNumber ? { loanFileNumber } : {}), page: config.params?.page ?? 0, size: PAGE_SIZE },
        signal: config.signal
      })
  });
}
export const typeClient = tableClient(typesUrl);
export async function getRate(type: PledgeType, signal: AbortSignal): Promise<number> {
  const collateralTypeCode = asNumber(type.collateralTypeCode);
  valid(collateralTypeCode && asNumber(type.id));
  const { data } = await http.get(base + 'load-max-able-to-mortgage-of-collateral-type-by-code-msg', {
    params: { collateralTypeCode },
    signal
  });
  valid(finite(data?.maxAbleToMortgage) && data.maxAbleToMortgage >= 0);
  return data.maxAbleToMortgage;
}
export interface Instrument {
  letter: string;
  series: string;
  first: string;
  last: string;
  price?: number;
  demand?: boolean;
  number: string;
  subject: string;
  date: string;
  years: string;
  months: string;
  days: string;
}
export function blankInstrument(): Instrument {
  return { letter: '', series: '', first: '', last: '', number: '', subject: '', date: '', years: '', months: '', days: '' };
}
// Active catalog codes, grouped by the DTO used by the core translator.
const kinds: Readonly<Partial<Record<number, InstrumentKind>>> = {
  1: 'note',
  18: 'note',
  100: 'note',
  10: 'contract',
  14: 'contract',
  16: 'estate',
  19: 'estate',
  210: 'estate',
  220: 'estate',
  230: 'estate',
  240: 'estate',
  250: 'estate',
  271: 'estate',
  11: 'deposit',
  20: 'deposit',
  110: 'deposit',
  260: 'deposit',
  270: 'deposit',
  9: 'guarantee',
  40: 'guarantee',
  41: 'guarantee',
  42: 'guarantee',
  43: 'guarantee',
  44: 'guarantee',
  302: 'guarantee',
  330: 'guarantee',
  340: 'guarantee',
  341: 'guarantee',
  5: 'bonds',
  6: 'shares',
  150: 'zone',
  170: 'machine',
  7: 'other',
  21: 'cheque',
  120: 'other',
  131: 'other',
  273: 'other',
  274: 'other',
  276: 'other',
  278: 'other',
  320: 'cheque'
};
export function instrumentKind(code: unknown) {
  const key = asNumber(code);
  return key ? (kinds[key] ?? null) : null;
}
export function missingInstrument(code: unknown) {
  const m = messages.specialist;
  switch (asNumber(code)) {
    case 111:
      return m.electronicNote;
    case 112:
      return m.electronicCheque;
    case 15:
      return m.internalBond;
    case 300:
      return m.stockInquiry;
    default:
      return m.unknown;
  }
}
export function sheets(fields: Instrument) {
  const from = asNumber(fields.first),
    to = asNumber(fields.last);
  return from && to && to >= from && to <= 999999 ? to - from + 1 : 0;
}
function term(value: string) {
  if (!value) return undefined;
  const normalized = digits(value);
  if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(Number(normalized))) throw Error(m.choose);
  return Number(normalized);
}
function details(code: number, fields: Instrument, due: string, total: number) {
  const kind = instrumentKind(code);
  if (kind === 'contract') {
    if (!fields.number.trim() || !fields.subject.trim() || !fields.date) throw Error(m.choose);
    return {
      enforceableInternalContractDTO: {
        contractNumber: fields.number.trim(),
        contractSubject: fields.subject.trim(),
        contractDate: dateForCore(fields.date),
        dueDateYear: term(fields.years),
        dueDateMonth: term(fields.months),
        dueDateDay: term(fields.days)
      }
    };
  }
  const count = sheets(fields),
    numericSerial = asNumber(fields.series);
  if (
    !kind ||
    !count ||
    !fields.letter.trim() ||
    !numericSerial ||
    numericSerial > 2147483647 ||
    typeof fields.demand !== 'boolean' ||
    (!fields.demand && !due) ||
    !fields.price ||
    !asNumber(fields.price) ||
    fields.price > 999999999999999 ||
    total !== fields.price * count
  )
    throw Error(m.choose);
  return {
    promissoryNoteDTO: {
      alphabeticSerial: fields.letter.trim(),
      numericSerial,
      fromTotalTreasuryNumber: asNumber(fields.first),
      toTotalTreasuryNumber: asNumber(fields.last),
      count,
      sheetPrice: fields.price,
      onDemand: fields.demand,
      dueDate: fields.demand ? undefined : dateForCore(due)
    }
  };
}
export function registration(
  owner: Customer | null,
  type: PledgeType | null,
  total: number | undefined,
  rate: number | undefined,
  description: string,
  due: string,
  fields: Instrument,
  specialist = blankSpecialist()
) {
  const code = asNumber(type?.collateralTypeCode);
  if (!owner || !asNumber(owner.externalRef) || !type || !asNumber(type.id) || !code || !asNumber(total) || rate == null)
    throw Error(m.choose);
  const kind = instrumentKind(code);
  if (!kind) throw Error(m.choose);
  const ableToMortgageAmount = mortgage(total!, rate);
  if (ableToMortgageAmount == null) throw Error(m.choose);
  const specialized =
    kind === 'note' || kind === 'contract' ? details(code, fields, due, total!) : specialistDetails(kind, specialist, total!, rate);
  return {
    collateralDTO: {
      ...specialized,
      customerId: owner.externalRef,
      collateralTypeID: type.id,
      collateralTypeCode: code,
      totalAmount: total!,
      ableToMortgageAmount,
      totalMortgageAmount: 0,
      currencyCode: 'IRR',
      hasCommonCollateral: false,
      description: description.trim() || undefined,
      ...(kind === 'note' && !fields.demand ? { dueDate: dateForCore(due) } : {})
    }
  };
}
function vouchers(list: unknown): string[] {
  return Array.isArray(list) ? list.filter((v) => typeof v === 'string' || typeof v === 'number').map(String) : [];
}
export async function createPledge(payload: ReturnType<typeof registration>): Promise<Receipt> {
  const { data } = await http.post(base + 'collateral-create-msg', payload, { authRetryPolicy: 'never' });
  const code = asNumber(data?.collateralCode);
  valid(code);
  return { code, able: data.ableToMortgageAmount, vouchers: vouchers(data.registerVoucherForCreateCollateralList) };
}
export async function getFile(loanFileNumber: number, signal: AbortSignal): Promise<FileInfo> {
  valid(asNumber(loanFileNumber));
  const { data } = await http.get(base + 'get-loan-info-msg', {
    params: { loanFileNumber, isLC: false, checkFileStatus: true, collateralCode: 0, computeApprovalAmount: true },
    signal
  });
  const info = data?.loanFileInfoDTO;
  valid(info?.currencyCode);
  if (data.isFundsSubSystem || info.currencyCode !== 'IRR') throw Error(m.unsupported);
  return info;
}
export async function getOwnerList(loanFileNumber: number, owner: Customer, signal: AbortSignal): Promise<Pledge[]> {
  const { data } = await http.get(base + 'get-collateral-info-by-customer-id-msg', {
    params: { loanFileNumber, customerId: owner.externalRef, checkShareAllocation: false },
    signal
  });
  valid(Array.isArray(data?.customerCollateralDTOList));
  return data.customerCollateralDTOList;
}
export async function getPledge(loanFileNumber: number, collateralCode: number, signal: AbortSignal): Promise<Pledge> {
  const { data } = await http.get(base + 'get-collateral-info-msg', { params: { loanFileNumber, collateralCode }, signal });
  const row: Pledge = data?.customerCollateralDTO;
  valid(asNumber(row?.collateralCode) === collateralCode && asNumber(row.collateralType) && finite(row.remainMortgagedAmount));
  if (row.currencyCode !== 'IRR' || row.qardahalssanaFlag || row.gharzolhasanDTO || row.contractInfoDTO) throw Error(m.unsupported);
  if (
    row.sheetPrice != null &&
    (!asNumber(row.fromTotalTreasuryNumber) ||
      !asNumber(row.toTotalTreasuryNumber) ||
      row.fromTotalTreasuryNumber! > row.toTotalTreasuryNumber! ||
      row.remainMortgagedAmount !== (row.ableToMortgageAmount ?? row.totalAmount))
  )
    throw Error(m.unsupported);
  return row;
}
export type Allocation = Pledge & { assignedValue: number };
export function allocation(row: Pledge, amount: number | undefined, rows: Allocation[]): Allocation {
  if (rows.some((item) => item.collateralCode === row.collateralCode)) throw Error(m.duplicate);
  if (row.sheetPrice != null && amount !== row.remainMortgagedAmount) throw Error(m.limit);
  if (!amount || !asNumber(amount) || amount > row.remainMortgagedAmount) throw Error(m.limit);
  return { ...row, assignedValue: amount };
}
export function changes(loanFileNumber: number, rows: Allocation[]) {
  if (!asNumber(loanFileNumber) || !rows.length) throw Error(m.select);
  return {
    loanFileNumber,
    loanCollateralRecordDTOList: rows.map(
      ({
        collateralCode,
        collateralType,
        assignedValue,
        sheetPrice,
        fromTotalTreasuryNumber,
        toTotalTreasuryNumber,
        alphabeticSerial,
        numericSerial
      }) => ({
        ...(sheetPrice != null
          ? {
              sheetPrice,
              serialFrom: fromTotalTreasuryNumber,
              serialTo: toTotalTreasuryNumber,
              alphabeticSerial,
              numericSerial,
              fromTotalTreasuryNumber,
              toTotalTreasuryNumber
            }
          : {}),
        collateralCode,
        collateralType,
        assignedValue
      })
    ),
    removeLoanCollateralRecordDTOList: []
  };
}
type Changes = ReturnType<typeof changes>;
export async function preview(payload: Changes): Promise<number> {
  const { data } = await http.post(
    base + 'assign-collaterals-to-loan-for-compute-remain-amount-msg',
    {
      ...payload,
      calculateRemainAmountForAdjustment: false
    },
    { authRetryPolicy: 'never' }
  );
  valid(data?.operationFlag === true && finite(data.calculateRemainAmountToLoan));
  return data.calculateRemainAmountToLoan;
}
export async function assign(payload: Changes): Promise<Receipt> {
  const { data } = await http.post(
    base + 'insert-collateral-assign-to-loan-msg',
    { ...payload, computeCommission: false },
    { authRetryPolicy: 'never' }
  );
  if (data?.SepamFlag === true || data?.sepamFlag === true) return { sepam: true, vouchers: [] };
  valid(finite(data?.calculateRemainAmountToLoan));
  return { remaining: data.calculateRemainAmountToLoan, vouchers: vouchers(data.voucherNumbers) };
}
