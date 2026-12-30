import http from '@/services/axiosInstance';
import { messages } from '@/messages';
import { digits } from '@/forms/facility';
import { currentBusinessDay } from './facility';
export interface DepositAccount {
  externalRef: string;
  ownerName: string;
  businessDay: string;
  available: number;
  balance: number;
  blocked: number;
  opened?: string;
  maturity?: string;
  history: { letterNumber?: string; amount?: number; actionDate?: string; narrative?: string }[];
}
export async function accountInfo(externalRef: string, signal: AbortSignal) {
  const { data } = await http.get('/api/v1/lending/collateral/get-account-info-msg', { params: { externalRef }, signal });
  return data?.collateralAcountInfoDTO;
}
export async function depositAccount(input: string, signal: AbortSignal): Promise<DepositAccount> {
  const externalRef = digits(input);
  if (!externalRef) throw Error(messages.specialist.badAccount);
  const [dto, day] = await Promise.all([accountInfo(externalRef, signal), currentBusinessDay()]);
  if (
    !dto ||
    !dto.currencyCode ||
    !Number.isSafeInteger(dto.currentBookBalance) ||
    !Number.isSafeInteger(dto.sumBlockedAmount) ||
    !dto.ownerName
  )
    throw Error(messages.lending.invalid);
  if (dto.currencyCode !== 'IRR') throw Error(messages.specialist.badCurrency);
  const available = dto.currentBookBalance - dto.sumBlockedAmount;
  if (!Number.isSafeInteger(available) || dto.sumBlockedAmount < 0) throw Error(messages.lending.invalid);
  return {
    externalRef,
    ownerName: dto.ownerName,
    businessDay: day.toISOString().slice(0, 10),
    available,
    balance: dto.currentBookBalance,
    blocked: dto.sumBlockedAmount,
    opened: dto.effectiveDate ?? dto.openDate,
    maturity: dto.matureDate,
    history: Array.isArray(dto.blockAccountDetailList) ? dto.blockAccountDetailList : []
  };
}
