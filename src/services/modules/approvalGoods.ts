import { asNumber } from './approval';
import { messages } from '@/messages';

export function emptyLine() {
  return { goodsType: '', unit: '', count: '', goodsPrice: undefined as number | undefined, description: '' };
}
export function emptyGoods() {
  return { list: true, rows: [emptyLine()], description: '', amount: undefined as number | undefined };
}
export type Goods = ReturnType<typeof emptyGoods>;
export function lineTotal(row: ReturnType<typeof emptyLine>) {
  return (asNumber(row.count) ?? 0) * (row.goodsPrice ?? 0);
}
export function goodsTotal(data: Goods) {
  return data.list ? data.rows.reduce((sum, row) => sum + lineTotal(row), 0) : (data.amount ?? 0);
}
// Installment sales without an advance or discounts use the approved principal as their total.
export function goodsPayload(data: Goods, amount: number) {
  const m = messages.registration;
  const goodsDTOList = data.list
    ? data.rows.map((row) => {
        const unit = asNumber(row.unit),
          count = asNumber(row.count),
          goodsPrice = asNumber(row.goodsPrice);
        if (!unit || !count || !goodsPrice || !row.goodsType?.trim()) throw Error(m.goodsRequired);
        return { goodsType: row.goodsType.trim(), unit, count, goodsPrice, description: row.description?.trim(), status: 'INSERTED' };
      })
    : [];
  if (data.list ? !goodsDTOList.length : !data.description?.trim()) throw Error(m.goodsRequired);
  if (goodsTotal(data) !== amount) throw Error(m.goodsMismatch);
  // LoanTranslator reads both discount percentages on the single-transaction path.
  const goodsDTO = data.list
    ? undefined
    : {
        description: data.description.trim(),
        goodsPrice: amount,
        hasDiscount: false,
        bankShareDiscountPercent: 0,
        customerShareDiscountPercent: 0,
        bankShareDiscountAmount: 0,
        customerShareDiscountAmount: 0,
        totalDiscountAmount: 0,
        totalDiscountPercent: 0
      };
  return { goodsFlag: data.list, invoiceFlag: false, goodsDTO, goodsDTOList };
}
