import axios from 'axios';
import { PAGE_SIZE } from '@/config/pagination';
import http from '@/services/axiosInstance';
import { messages } from '@/messages';
const root = '/api/v1/lending/';
const base = root + 'facility/';
export const facilityListUrl = base + 'lookup-facility';
// Atlas reads through GET. The lending lookup is a POST inquiry with page parameters in the URL.
export const facilityTableClient = axios.create({
  adapter: async (config) => {
    const params = { page: config.params?.page ?? 0, size: PAGE_SIZE };
    const criteria = config.params ?? {};
    const args = ['facilityCode', 'title', 'contractId'].flatMap((name) => {
      const value = criteria[name];
      return value == null || value === ''
        ? []
        : [{ name, value, valueType: name === 'contractId' ? 'long' : 'string', operatorType: '=' }];
    });
    return http.post(facilityListUrl, { arguments: args }, { params, signal: config.signal });
  }
});
const m = messages.lending;
export const lendingCollateralUrl = root + 'collateral/get-all-active-collateral-type-list-for-lending-msg';
export const profilesUrl = root + 'vouchermanagement/get-financial-profile-list';
export interface FinancialProfile {
  id: number;
  title: string;
  code?: number;
}
export function isMurabaha(code?: string) {
  return code === '008' || code === '009';
}
export const factoringCode = '200';
export interface ProductRow extends Record<string, unknown> {
  facilityCode: string;
  title: string;
  contractCode: string;
  contractDescription: string;
  contractId?: number;
  activeFlag?: boolean;
  currencyCode?: string;
}
export interface ProductContract {
  code: string;
  description: string;
  facilityDTOS: ProductRow[];
}
export interface Allocation {
  collateralType: { id: number | null; description?: string };
  principleRatioPercentile?: number | null;
  interestRatioPercentile?: number | null;
}
export interface Facility extends Partial<ProductRow> {
  facilityId?: number;
  facilityVersion?: number;
  version?: number;
  startDate?: string | null;
  endDate?: string | null;
  financialProfileId?: number;
  targetCustomers?: string[];
  subLedgerId?: number;
  subLedgerCode?: string;
  subLedgerDescription?: string;
  regionId?: number;
  regionDescription?: string;
  economicSectionId?: number;
  economicSectionDescription?: string;
  penaltyCalculationBaseId?: number;
  penaltyCalculationBaseDescription?: string;
  loanInterestModelId?: number;
  loanInterestModelDescription?: string;
  connectedAccountTypeIdList?: number[];
  contractFormTypeIdList?: number[];
  interestCalculationMethodIdList?: number[];
  collateralTypeAllocatedList?: Allocation[];
  subsystemCode?: string;
  leasingFlag?: boolean;
  fundsFlag?: boolean;
  amountMin?: number | null;
  amountMax?: number | null;
  durationMin?: number;
  durationMax?: number;
}
export interface Choice {
  id: number;
  description: string;
  code?: string;
}
function checked<T>(value: T | null | undefined): T {
  if (value == null) throw Error(m.invalid);
  return value;
}
function list<T>(data: unknown): T[] {
  if (!Array.isArray(data) || data.some((row) => !row || typeof row !== 'object')) throw Error(m.invalid);
  return data;
}
export async function catalog() {
  const { data } = await http.get(root + 'contract/get-contracts-and-facilities-list-msg');
  return list<ProductContract>(data?.contractFacilityDto?.lendingContractFacility).map((c) => ({
    ...c,
    facilityDTOS: list<ProductRow>(c.facilityDTOS ?? []).map((row) => ({
      ...row,
      contractCode: c.code,
      contractDescription: c.description
    }))
  }));
}
export async function showFacility(code: string) {
  if (!/^\d{1,30}$/.test(code)) throw Error(m.invalid);
  const { data } = await http.get(base + 'get-facility-info', { params: { facilityCode: code } });
  const dto = checked<Facility>(data?.facilityDTO);
  if (dto.facilityCode !== code || !dto.contractId || !dto.title) throw Error(m.invalid);
  return dto;
}
export async function resolveContract(contract: ProductContract, original?: Facility) {
  // The summary projection lacks IDs. Never use a disabled product as the detail lookup.
  const active = contract.facilityDTOS.filter((row) => row.activeFlag !== false);
  const known = active.find((row) => row.contractId != null);
  const product = original?.contractId ? original : (known ?? (await showFacility(checked(active[0]).facilityCode)));
  if (product.contractCode !== contract.code || !Number.isSafeInteger(product.contractId)) throw Error(m.invalid);
  return { id: checked(product.contractId), records: [...active, product] };
}
export async function productsForContract(contract: ProductContract) {
  const code = contract.code;
  const { id: contractId } = await resolveContract(contract);
  const { data } = await http.get(base + 'get-facility-list-for-contract', { params: { contractId } });
  return list<ProductRow>(data?.facilityDTOList).filter((x) => x.facilityCode && (!x.contractCode || x.contractCode === code));
}
export async function accountTypes() {
  const { data } = await http.get(base + 'get-valid-account-types');
  return list<Choice>(data?.accountTypes);
}
export async function contractForms(contractId: number) {
  const { data } = await http.get(root + 'approval/get-bank-contract-type-list', { params: { contractId } });
  return list<Choice>(data?.bankContractTypeList);
}
export async function fundsSystems() {
  const { data } = await http.get(root + 'funds-contract/load-funds-sub-system-list-msg');
  return list<Choice>(data?.fundsSubSystemList);
}
export async function saveFacility(facilityDTO: Facility, edit: boolean) {
  const { data } = await http.post(base + (edit ? 'edit-facility' : 'register-facility'), { facilityDTO });
  if (edit ? data?.operationFlag !== true : typeof data?.facilityCode !== 'string' || !data.facilityCode.trim()) throw Error(m.failed);
  return edit ? facilityDTO.facilityCode : (data.facilityCode as string);
}
export interface FactoringTerms {
  customerCreditLimitForMOI: number;
  customerCreditLimitForPBO: number;
  commissionRateForProductSupplying: number;
  commissionRateForServiceSupplying: number;
}
export interface BasicInfo {
  id?: number;
  facilityCode: string;
  contractCode: string;
  year: number;
  annualLimitAmount: number;
  suspensionPeriodMonths: number;
  factoringFacilityBasicInfoDTO: FactoringTerms;
}
function businessDay(value: unknown) {
  const day = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error(m.invalid);
  const date = new Date(day + 'T00:00:00Z');
  if (date.toISOString().slice(0, 10) !== day) throw Error(m.invalid);
  return date;
}
export async function currentBusinessDay() {
  const { data } = await http.get(root + 'system/load-current-business-date-msg');
  return businessDay(data?.currentBusinessDate);
}
export async function financialYear() {
  const date = await currentBusinessDay();
  const year = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { timeZone: 'UTC', year: 'numeric' })
    .formatToParts(date)
    .find((p) => p.type === 'year');
  return Number(checked(year).value);
}
export async function readBasicInfo(facilityCode: string) {
  const { data, status } = await http.post(base + 'get-facility-basic-info-by-facility-code', { facilityCode });
  // Develop omits the null DTO when there is no active record.
  const info: BasicInfo | null = data?.facilityBasicInfoResponseDTO;
  if (
    info == null &&
    (status === 200 || info === null) &&
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    Object.keys(data).every((key) => key === 'currentBusinessDate' || key === 'facilityBasicInfoResponseDTO')
  ) {
    if ('currentBusinessDate' in data) businessDay(data.currentBusinessDate);
    return null;
  }
  if (
    !Number.isSafeInteger(info?.id) ||
    info?.facilityCode !== facilityCode ||
    info.contractCode !== factoringCode ||
    !info.factoringFacilityBasicInfoDTO
  )
    throw Error(m.invalid);
  return info;
}
export async function saveBasicInfo(facilityBasicInfoRequestDTO: BasicInfo) {
  const action = facilityBasicInfoRequestDTO.id == null ? 'register' : 'edit';
  const { data } = await http.post(base + action + '-facility-basic-info', { facilityBasicInfoRequestDTO });
  if (data?.operationFlag !== true) throw Error(m.failed);
}
