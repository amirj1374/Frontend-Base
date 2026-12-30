import { decimal, digits, dateForCore } from '@/forms/facility';
import type { Facility } from '@/services/modules/facility';
import { isMurabaha } from '@/services/modules/facility';
import { messages } from '@/messages';
const m = messages.lending;
export const ranges = [
  { title: m.duration, keys: ['durationMin', 'durationMax'], length: 3, places: 0 },
  { title: m.interest, keys: ['interestRateMin', 'interestRateMax'], length: 6, places: 2 },
  { title: m.penaltyRate, keys: ['penaltyRateMin', 'penaltyRateMax'], length: 6, places: 2 },
  { title: m.commission, keys: ['commissionRateMin', 'commissionRateMax'], length: 5, places: 2 },
  { title: m.grace, keys: ['sitDurationMin', 'sitDurationMax'], length: 2, places: 0 },
  { title: m.frequency, keys: ['installmentFrequencyMin', 'installmentFrequencyMax'], length: 2, places: 0 }
] as const;
export const decimalKeys = [
  'minRatioOfAdvancePayFor',
  'fieldBankShareInterestPercent',
  'notReceiptCommission',
  'discountFactorRate'
] as const;
export const factoringFields = [
  { key: 'factoringProductMaxDuration', label: m.goodsMonths, places: 0 },
  { key: 'factoringServiceMaxDuration', label: m.serviceMonths, places: 0 },
  { key: 'factoringProductSharePercent', label: m.goodsPercent, places: 2 },
  { key: 'factoringServiceSharePercent', label: m.servicePercent, places: 2 }
] as const;
export const isRialProduct = (f: Facility) => f.currencyCode === 'IRR' && !f.fundsFlag;
export function validateNewFacility(dto: Facility) {
  const validId = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
  if (
    !dto.currencyCode ||
    !validId(dto.contractId) ||
    !validId(dto.financialProfileId) ||
    !validId(dto.penaltyCalculationBaseId) ||
    typeof dto.fundsFlag !== 'boolean' ||
    [...decimalKeys, 'interestRateMin', 'interestRateMax', 'penaltyRateMin', 'penaltyRateMax'].some(
      (k) => typeof dto[k] !== 'number' || !Number.isFinite(dto[k]) || Number(dto[k]) < 0
    )
  )
    throw Error(m.invalid);
  if (isMurabaha(dto.contractCode) && dto.instalmentFlag !== true) throw Error(m.invalid);
  if (
    isRialProduct(dto) &&
    (!validId(dto.loanInterestModelId) ||
      !dto.interestCalculationMethodIdList?.length ||
      !dto.interestCalculationMethodIdList.every(validId) ||
      !validId(dto.amountMin) ||
      !validId(dto.amountMax) ||
      Number(dto.interestRateMin) <= 0)
  )
    throw Error(m.invalid);
  for (const prefix of ['interestRate', 'penaltyRate', 'amount'])
    if (Number(dto[prefix + 'Min']) > Number(dto[prefix + 'Max'])) throw Error(m.order);
}
export function maximum(min: unknown) {
  return (v: unknown) => !digits(v) || !digits(min) || Number(digits(v)) >= Number(digits(min)) || m.order;
}
function convert(v: unknown, places: number, max?: number) {
  if (v == null || v === '') return null;
  const test = decimal(places, max)(v);
  if (test !== true) throw Error(test);
  return Number(digits(v));
}
export function toFacility(form: Facility, original: Facility): Facility {
  const dto: Facility = { ...form };
  for (const key of ['startDate', 'endDate'] as const) dto[key] = dateForCore(form[key], original[key]);
  for (const range of ranges) {
    for (const key of range.keys)
      if (form[key] !== undefined) {
        const n = convert(form[key], range.places, range.places ? 99.99 : undefined);
        Object.assign(dto, { [key]: n });
      }
  }
  for (const key of decimalKeys) if (form[key] !== undefined) dto[key] = convert(form[key], 2);
  for (const { key, places } of factoringFields)
    if (form[key] !== undefined) dto[key] = convert(form[key], places, places ? 100 : undefined);
  if (form.collateralTypeAllocatedList)
    dto.collateralTypeAllocatedList = form.collateralTypeAllocatedList.map((a) => ({
      ...a,
      principleRatioPercentile: convert(a.principleRatioPercentile, 2, 999.99),
      interestRatioPercentile: convert(a.interestRatioPercentile, 2, 999.99)
    }));
  return dto;
}
