import axios from 'axios';
import http from '@/services/axiosInstance';
import { normalizeDigits } from '@/forms';
import { messages } from '@/messages';
import { PAGE_SIZE } from '@/config/pagination';

const root = '/api/v1/lending/';
export const loansUrl = root + 'loanfile/loan-file-lookup';
export const productsUrl = root + 'facility/get-facility-list-for-contract';
export const accountsUrl = root + 'approval/get-account-list-for-loan';

export interface Customer {
  id: number;
  externalRef: number;
  name: string;
  warning?: string;
}
export interface LoanFile {
  loanFileNumber: number;
  branchCode?: number;
  customerId?: number;
  customerCodes?: string;
  customerTitle?: string;
  facilityTitle?: string;
  contractTitle?: string;
  fileStatus?: string;
  currencyCode?: string;
}
export interface Account {
  code: string;
  description?: string;
}
export interface ProductSelection {
  contractId: number;
  contractCode: string;
  contractTitle: string;
  facilityId: number;
  facilityCode: string;
  title: string;
  currencyCode: string;
}

export function asNumber(value: unknown) {
  const digits = normalizeDigits(String(value ?? '').trim());
  return /^\d+$/.test(digits) && Number.isSafeInteger(Number(digits)) && Number(digits) > 0 ? Number(digits) : null;
}
export async function searchCustomer(externalRef: number, signal: AbortSignal, ownerLookup = false) {
  const { data } = await http.get(root + 'collateral/customer-name-get-by-id-msg', { params: { customerCode: externalRef }, signal });
  if (data?.customerId == null && !data?.customerName) return null;
  const id = asNumber(data?.customerId);
  const name = typeof data?.customerName === 'string' ? data.customerName.trim() : '';
  if (!id || !name) throw Error(messages.lending.invalid);
  if (ownerLookup) return { blocked: false as const, customer: { id, externalRef, name } };
  const { data: result } = await http.get(root + 'approval/check-for-valid-customer', {
    params: { customerId: id, checkSuspects: true },
    signal
  });
  if (typeof result?.validFlag !== 'boolean' || (result.stopOperation != null && typeof result.stopOperation !== 'boolean'))
    throw Error(messages.lending.invalid);
  if (result.stopOperation || !result.validFlag) return { blocked: true as const };
  const warning = [result.exceptionMessage, result.shahabCodeWarning]
    .filter((v): v is string => typeof v === 'string' && !!v.trim())
    .join(' ');
  return { blocked: false as const, customer: { id, externalRef, name, warning } satisfies Customer };
}

// Atlas requests pages through GET. Preserve the application client and cancellation for POST inquiries.
export const loanClient = axios.create({
  adapter(config) {
    const criteria = config.params ?? {};
    const args = ['loanFileNumber'].flatMap((name) => {
      const value = criteria[name + '.equals'] ?? criteria[name];
      if (value == null || value === '') return [];
      const number = asNumber(value);
      if (!number) throw Error(messages.lending.number);
      return [{ name, value: number, valueType: 'long', operatorType: '=' }];
    });
    return http.post(loansUrl, { arguments: args }, { params: { page: criteria.page ?? 0, size: PAGE_SIZE }, signal: config.signal });
  }
});

export function productClient(contractId: number) {
  return axios.create({
    adapter(config) {
      return http.get(productsUrl, {
        params: { contractId, activeFlag: true, showFacility: false, page: config.params?.page ?? 0, size: PAGE_SIZE },
        signal: config.signal
      });
    }
  });
}

export async function verifyAccountCurrency(code: string, currency: string, signal: AbortSignal) {
  const { data } = await http.get(root + 'collateral/get-account-info-msg', { params: { externalRef: code }, signal });
  const actual = data?.collateralAcountInfoDTO?.currencyCode;
  if (typeof actual !== 'string' || !actual.trim()) throw Error(messages.registration.currencyUnknown);
  if (actual.trim() !== currency) throw Error(messages.registration.currencyError);
}

export function accountClient(customerId: number, product: ProductSelection) {
  const { contractId, facilityId, currencyCode } = product;
  return axios.create({
    adapter(config) {
      return http.post(
        accountsUrl,
        { customerId, contractId, facilityId, currencyCode, coLoanCustomerList: [] },
        { params: { page: config.params?.page ?? 0, size: PAGE_SIZE }, signal: config.signal }
      );
    }
  });
}
