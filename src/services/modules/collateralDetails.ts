import { messages } from '@/messages';
import { digits, dateForCore } from '@/forms/facility';
import { formatPersianDate } from '@/forms/persianDate';
import type { DepositAccount } from './depositCollateral';
const m = messages.specialist;
type Key = keyof typeof m;
type Control = 'text' | 'date' | 'integer' | 'money';
export interface Field {
  key: Key;
  control: Control;
  max?: number;
  optional?: boolean;
}
const textField = (key: Key, max?: number, optional = false): Field => ({ key, control: 'text', max, optional });
const integer = (key: Key, max?: number): Field => ({ key, control: 'integer', max });
const amount = (key: Key, max?: number): Field => ({ key, control: 'money', max });
const date = (key: Key): Field => ({ key, control: 'date' });
const evaluation = [date('evaluationDate'), amount('expertValue'), textField('expertDescription', undefined, true)];
export const forms = {
  estate: [textField('registrationPlauqeNumber', 12), textField('estateAddress', 120), ...evaluation],
  machine: [textField('machinarySpec'), ...evaluation],
  guarantee: [integer('issueBankCode'), integer('bnkGuarNo', 19), integer('guaranteeTypeId'), date('bnkGuarIssueDate'), date('dueDate')],
  zone: [
    textField('contractNumber', 12),
    date('contractDate'),
    textField('thirdPartyName', 50),
    textField('thirdPartySpecification', 50),
    textField('contractSubject', 30),
    integer('contractTerm', 5),
    textField('estateNumber', 30),
    textField('estateAddress', 120),
    ...evaluation
  ],
  bonds: [
    textField('title'),
    integer('year', 4),
    integer('turn', 18),
    date('dueDate'),
    integer('serialFrom', 6),
    integer('serialTo', 6),
    amount('amount', 15),
    textField('publisher'),
    integer('guarantorOrganization')
  ],
  shares: [
    textField('organizationCode'),
    textField('organizationName'),
    integer('certificateOfDepositNumber'),
    textField('shareholderCode'),
    amount('pricePerShare'),
    integer('stocksCount'),
    textField('proxyFormNumber', 150),
    date('proxyFormDate'),
    textField('registrationCode', 20),
    textField('registrationOffice', 200)
  ],
  other: [date('dueDate')],
  cheque: [textField('chequeSerialNumber'), date('dueDate')],
  deposit: [amount('blockedAmount'), textField('letterNumberBlocking'), date('letterDateBlocking')]
} satisfies Record<string, Field[]>;
export type Specialist = keyof typeof forms;
export type InstrumentKind = Specialist | 'note' | 'contract';
export type Values = Partial<Record<Key, string | number>>;
export interface SpecialistDraft {
  values: Values;
  deposit?: DepositAccount;
}
export function blankSpecialist(): SpecialistDraft {
  return { values: {} };
}
export function validateValue(field: Field, value: unknown) {
  const raw = String(value ?? '').trim();
  if (!raw) return field.optional || messages.pledge.choose;
  if (field.max && raw.length > field.max) return messages.lending.range;
  if (field.control === 'date') {
    const time = Date.parse(raw);
    return (/^\d{4}-\d{2}-\d{2}$/.test(raw) && Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === raw) || m.invalid;
  }
  if (field.control === 'text') return true;
  const number = Number(digits(raw));
  return (/^\d+$/.test(digits(raw)) && Number.isSafeInteger(number) && number > 0) || messages.pledge.positive;
}
export function bondCount(v: Values) {
  const count = Number(digits(v.serialTo)) - Number(digits(v.serialFrom)) + 1;
  return v.serialFrom && v.serialTo && Number.isSafeInteger(count) && count > 0 && count <= 999999 ? count : 0;
}
export function calculated(kind: Specialist, draft: SpecialistDraft) {
  const v = draft.values;
  switch (kind) {
    case 'estate':
    case 'zone':
    case 'machine':
      return Number(v.expertValue);
    case 'deposit':
      return Number(v.blockedAmount);
    case 'bonds':
      return bondCount(v) * Number(v.amount);
    case 'shares':
      return Number(digits(v.stocksCount)) * Number(v.pricePerShare);
    default:
      return undefined;
  }
}
export function mortgage(total: number, rate: number) {
  if (!Number.isSafeInteger(total) || total <= 0 || !Number.isFinite(rate) || rate < 0) return undefined;
  const [whole, fraction = ''] = String(rate).split('.');
  if (!/^\d+$/.test(whole) || !/^\d*$/.test(fraction)) return undefined;
  const divisor = 100n * 10n ** BigInt(fraction.length);
  const result = Number((BigInt(total) * BigInt(whole + fraction) + divisor / 2n) / divisor);
  return Number.isSafeInteger(result) ? result : undefined;
}
export function specialistDetails(kind: Specialist, draft: SpecialistDraft, total: number, rate: number) {
  const expected = calculated(kind, draft);
  if (expected !== undefined && expected !== total) throw Error(m.invalid);
  const values: Values = {};
  for (const field of forms[kind]) {
    const raw = draft.values[field.key];
    const check = validateValue(field, raw);
    if (check !== true) throw Error(m.invalid);
    if (raw == null || raw === '') continue;
    values[field.key] =
      field.control === 'text' ? String(raw).trim() : field.control === 'date' ? dateForCore(String(raw))! : Number(digits(raw));
  }
  const { expertValue, evaluationDate, expertDescription, ...data } = values;
  const appraisal = { collateralExpertEvaluationDTOList: [{ expertValue, evaluationDate, description: expertDescription }] };
  switch (kind) {
    case 'estate':
      return { ...appraisal, estateDTO: { ...data, qardahalssanaMortgage: false } };
    case 'zone':
      return { ...appraisal, tripartiteContractEconomyZoneDTO: data };
    case 'machine':
      return { ...appraisal, bondedGoodsMachinaryDTO: { ...data, qardahalssanaMortgage: false } };
    case 'guarantee':
      if (String(data.dueDate) < String(data.bnkGuarIssueDate)) throw Error(m.dateOrder);
      return { bnkGuarCollateralDTO: data };
    case 'deposit':
      if (!draft.deposit || !draft.deposit.externalRef || !draft.deposit.businessDay) throw Error(m.badAccount);
      if (total > draft.deposit.available) throw Error(m.exceeded);
      if (String(data.letterDateBlocking).slice(0, 10) > draft.deposit.businessDay) throw Error(m.badLetterDate);
      return {
        depositInvestmentDTO: { ...data, externalRef: draft.deposit.externalRef, blockedDate: dateForCore(draft.deposit.businessDay) }
      };
    case 'shares':
      return { stocksInBourceDTO: { ...data, mortgagePricePerShare: mortgage(Number(data.pricePerShare), rate) } };
    case 'bonds':
      return { sharesBondsDTO: { ...data, count: bondCount(data) } };
    case 'other':
    case 'cheque':
      return data;
  }
}
export function specialistSummary(kind: Specialist, draft: SpecialistDraft) {
  const account =
    kind === 'deposit' && draft.deposit
      ? [
          m.warning,
          m.account + ' ' + draft.deposit.externalRef,
          m.holder + ' ' + draft.deposit.ownerName,
          m.blockedDate + ' ' + formatPersianDate(draft.deposit.businessDay)
        ]
      : [];
  return account.concat(
    forms[kind].flatMap((field) => {
      const val = draft.values[field.key];
      if (!val) return [];
      return [
        m[field.key] +
          ' ' +
          (field.control === 'date'
            ? formatPersianDate(String(val))
            : field.control === 'money'
              ? Number(val).toLocaleString('fa-IR')
              : val)
      ];
    })
  );
}
