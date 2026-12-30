import axios from 'axios';
import http from '@/services/axiosInstance';
import { PAGE_SIZE } from '@/config/pagination';
import { messages } from '@/messages';
import { normalizeDigits } from '@/forms';
import { asNumber } from './approval';

export const customerInquiries = {
  obligations: { url: '/api/v1/lending/loan/get-customer-obligations', key: 'obligationType' },
  guarantees: { url: '/api/v1/lending/loan/get-guarantees-information-by-customer', key: 'loadType' }
} as const;
export type CustomerInquiryKind = keyof typeof customerInquiries;

export function inquirySymbol(value: string | null) {
  const symbol = normalizeDigits(value?.trim() ?? '');
  return /^[\p{L}\p{N}]$/u.test(symbol) ? symbol : '';
}

export function customerInquiryClient(kind: CustomerInquiryKind, externalRef: number, code: string) {
  const { url, key } = customerInquiries[kind];
  const symbol = inquirySymbol(code);
  if (!asNumber(externalRef) || (!symbol && (kind === 'obligations' || code?.trim()))) throw Error(messages.customerInquiry.invalid);
  return axios.create({
    async adapter(config) {
      const page = config.params?.page ?? 0;
      if (!Number.isSafeInteger(page) || page < 0) throw Error(messages.customerInquiry.invalid);
      const response = await http.get(url, {
        params: { externalRef, ...(symbol ? { [key]: symbol } : {}), page, size: PAGE_SIZE },
        signal: config.signal
      });
      const { content, page: meta } = response.data ?? {};
      if (
        !Array.isArray(content) ||
        content.length > PAGE_SIZE ||
        !Number.isSafeInteger(meta?.totalElements) ||
        meta.totalElements < content.length ||
        (meta.number != null && meta.number !== page)
      )
        throw Error(messages.customerInquiry.invalid);
      const rows = content.map((row: Record<string, unknown>, index: number) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error(messages.customerInquiry.invalid);
        const card = row.creditCardFileObligationInformation;
        const rowKey = page * PAGE_SIZE + index + 1;
        if (!card || typeof card !== 'object') return { ...row, rowKey };
        const { cardNumber, ...details } = card as Record<string, unknown>;
        const last = typeof cardNumber === 'string' ? cardNumber.replace(/\D/g, '').slice(-4) : '';
        return { ...row, rowKey, creditCardFileObligationInformation: { ...details, cardNumber: last ? '•••• ' + last : undefined } };
      });
      return { ...response, data: { ...response.data, content: rows } };
    }
  });
}
