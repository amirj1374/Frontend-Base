import type { Header } from '@amirjalili1374/ui-kit/table';
import { messages } from '@/messages';
import { formatPersianDate } from '@/forms/persianDate';
import type { CustomerInquiryKind } from '@/services/modules/customerInquiry';

const m = messages.customerInquiry;
type Key = keyof typeof m;
type Row = Record<string, unknown>;
const numberFormat = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 12 });
const amounts = new Set<Key>([
  'loanAmount',
  'guaranteeAmount',
  'principalRemain',
  'cashDepositAmount',
  'obligationNet',
  'repaymentUpToNow',
  'overdueDebitBalance',
  'undueDebitBalance',
  'currentDueBalance',
  'pastDueBalance',
  'arrearsBalance',
  'repaymentSuspiciousBalance',
  'totalDebitBalance',
  'cardTotalCredit',
  'cardRemainedTotalCredit',
  'segmentCredit',
  'remainedSegmentCredit'
]);

function display(key: Key, value: unknown) {
  if (typeof value === 'boolean') return value ? messages.inquiry.yes : messages.inquiry.no;
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  if (key.endsWith('Date')) return formatPersianDate(String(value));
  if (amounts.has(key) && typeof value === 'number') return numberFormat.format(value);
  return String(value).trim();
}

export function inquiryHeaders(kind: CustomerInquiryKind): Header[] {
  const keys: Key[] =
    kind === 'obligations'
      ? [
          'loanFileNumber',
          'facilityTitle',
          'contractTitle',
          'branchName',
          'statusTitle',
          'guarantorFlag',
          'loanAmount',
          'guaranteeAmount',
          'obligationNet'
        ]
      : [
          'loanFileNumber',
          'customerFullName',
          'branchName',
          'statusTitle',
          'issuanceDate',
          'contractDueDate',
          'currencyCode',
          'guaranteeAmount',
          'totalDebitBalance'
        ];
  return keys.map((key) => ({
    key,
    title: m[key],
    sortable: false,
    formatter: (value: unknown) => display(key, value) || messages.common.unknown
  }));
}

export function inquiryDetails(input: Row) {
  function section(title: string, row: Row, keys: Key[]) {
    return {
      title,
      fields: keys.flatMap((key) => {
        const value = display(key, row[key]);
        return value ? [{ key, label: m[key], value }] : [];
      })
    };
  }
  const card = input.creditCardFileObligationInformation;
  return [
    section(m.identity, input, [
      'loanFileNumber',
      'customerFullName',
      'branchCode',
      'branchName',
      'facilityTitle',
      'contractTitle',
      'statusTitle',
      'guarantorFlag',
      'currencyCode',
      'approvalDate',
      'firstGrantDate',
      'issuanceDate',
      'contractDueDate',
      'guaranteeDurationDay'
    ]),
    section(m.balances, input, [
      'loanAmount',
      'guaranteeAmount',
      'principalRemain',
      'cashDepositAmount',
      'obligationNet',
      'repaymentUpToNow',
      'overdueDebitBalance',
      'undueDebitBalance',
      'currentDueBalance',
      'pastDueBalance',
      'arrearsBalance',
      'repaymentSuspiciousBalance',
      'totalDebitBalance'
    ]),
    section(m.card, card && typeof card === 'object' ? (card as Row) : {}, [
      'cardNumber',
      'cardTypeDescription',
      'cardStatusDescription',
      'fileStatusDescription',
      'segmentDescription',
      'cardTotalCredit',
      'cardRemainedTotalCredit',
      'segmentCredit',
      'remainedSegmentCredit',
      'cardIssueDate',
      'cardExpireDate'
    ])
  ].filter((group) => group.fields.length);
}
