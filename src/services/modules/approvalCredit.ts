import http from '@/services/axiosInstance';
import { messages } from '@/messages';
import { dateForCore, digits } from '@/forms/facility';
import type { Account } from './approval';

const m = messages.inquiry;
export const persons = [
  { title: m.individual, value: 'INDIVIDUAL' },
  { title: m.legal, value: 'LEGAL' }
];

export function emptyPayesh() {
  return { enabled: false, account: null as Account | null, start: '', end: '', code: '' };
}

export function emptyCredit() {
  return { personType: '', iranScore: '', sapScore: '', sapRating: '', independent: '' };
}

export function payeshPayload(p: ReturnType<typeof emptyPayesh>) {
  if (!p.enabled) return { isPayeshEnabled: false, payeshAccountsList: [] };
  const accountID = p.account?.code.trim();
  const validDay = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  if (!accountID || !validDay(p.start) || !validDay(p.end) || p.end < p.start) throw Error(m.invalidPayesh);
  return {
    isPayeshEnabled: true,
    accountID,
    startDate: dateForCore(p.start),
    endDate: dateForCore(p.end),
    payeshRequestCode: p.code?.trim() || undefined,
    payeshAccountsList: [{ accountID }]
  };
}

export async function resolveCredit(c: ReturnType<typeof emptyCredit>, signal: AbortSignal) {
  const score = digits(c.iranScore);
  const sap = digits(c.sapScore);
  if (
    !persons.some((p) => p.value === c.personType) ||
    !/^\d+$/.test(score) ||
    Number(score) > 2147483647 ||
    (sap && (!/^\d+(\.\d+)?$/.test(sap) || !Number.isFinite(Number(sap))))
  )
    throw Error(m.invalidGrade);
  const iranCreditRatingScore = Number(score);
  const { data } = await http.get('/api/v1/lending/general/get-credit-risk-grade', {
    params: { score: iranCreditRatingScore, personType: c.personType },
    signal
  });
  if (typeof data?.grade !== 'string' || !data.grade.trim()) throw Error(m.invalidGrade);
  return {
    iranCreditRatingScore,
    iranCreditRatingRating: data.grade.trim(),
    sapScore: sap ? Number(sap) : undefined,
    sapRating: c.sapRating?.trim() || undefined,
    independentInstitutionsRating: c.independent?.trim() || undefined
  };
}
