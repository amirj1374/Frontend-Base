import http from '@/services/axiosInstance';
import { messages } from '@/messages';
import { asNumber, type LoanFile } from './approval';

const root = '/api/v1/lending/';
const m = messages.inquiry;
export type InquiryKind = 'approval' | 'loan';
export type Details = Record<string, unknown>;

export function detail(value: unknown): Details {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Details) : {};
}

function checkFile(row: Details, file: LoanFile) {
  if (row.loanFileNumber != null && asNumber(row.loanFileNumber) !== asNumber(file.loanFileNumber)) throw Error(m.mismatch);
  if (row.customerId != null && file.customerId != null && String(row.customerId) !== String(file.customerId)) throw Error(m.mismatch);
}

export async function inquire(kind: InquiryKind, file: LoanFile, signal: AbortSignal): Promise<Details> {
  const loanFileNumber = asNumber(file.loanFileNumber);
  if (!loanFileNumber) throw Error(m.missing);
  if (kind === 'approval') {
    const { data } = await http.post(root + 'approval/get-approval-info', { loanFileNumber, byHistoryFlag: false }, { signal });
    const result = detail(data);
    if (!Object.keys(detail(result.approvalDTO)).length && !Object.keys(detail(result.requestInfoDTO)).length) throw Error(m.missing);
    if (result.loanFileNumber != null && asNumber(result.loanFileNumber) !== loanFileNumber) throw Error(m.mismatch);
    return result;
  }
  // LoadLoanFileInfoAssembler reads referenceNumber even when loanFileNumber is present.
  const { data } = await http.get(root + 'loan/load-loan-file-info-msg', {
    params: { referenceNumber: loanFileNumber, requestFlag: false, isLC: false },
    signal
  });
  const result = detail(data?.loanFileDTO);
  if (!asNumber(result.loanFileNumber)) throw Error(m.missing);
  checkFile(result, file);
  return result;
}

export async function loadLedger(file: LoanFile, signal: AbortSignal): Promise<Details> {
  const loanFileNumber = asNumber(file.loanFileNumber);
  if (!loanFileNumber) throw Error(m.missing);
  const { data } = await http.get(root + 'loanfile/get-ledger-info-for-loan', { params: { loanFileNumber, byHistoryFlag: false }, signal });
  checkFile(detail(data?.loanFileDTO), file);
  if (!Array.isArray(data?.ledgerList)) throw Error(m.ledgerEmpty);
  return { financialProfileName: data.financialProfileName, ledgerList: data.ledgerList };
}
