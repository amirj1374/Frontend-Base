import { normalizeDigits, rules } from '@/forms';
import { messages } from '@/messages';
const m = messages.lending;
export function digits(value: unknown) {
  return normalizeDigits(String(value ?? '').trim()).replace('٫', '.');
}
export function decimal(places: number, max?: number) {
  return (v: unknown) => {
    const s = digits(v);
    if (!s) return true;
    if (!/^\d+(\.\d+)?$/.test(s)) return m.number;
    if ((s.split('.')[1]?.length ?? 0) > places) return places ? m.precision : m.integer;
    if (max != null && Number(s) > max) return m.range;
    return Number(s) <= Number.MAX_SAFE_INTEGER || m.badAmount;
  };
}
export const required = rules.required();
export const amountRule = (v: unknown) => v == null || Number.isSafeInteger(v) || m.badAmount;
export function dateForCore(day: string | null | undefined, original?: string | null) {
  if (!day) return day;
  if (day === original?.slice(0, 10)) return original;
  return day + ' 00:00:00.0';
}
