import axios from 'axios';
import { messages } from '@/messages';
import axiosInstance from '@/services/axiosInstance';

export interface CollateralGroupRow {
  collateralTypeId: number;
  collateralTypeName: string;
  collateralTypeCode: string;
  collateralGroupTypeId?: number | null;
  collateralGroupTypeName?: string | null;
}

const base = '/api/v1/lending/gradingbranch';

export const collateralListUrl = `${base}/get-all-active-collateral-type-along-with-group-type-message`;

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
export function validCollateralInput(value: unknown): value is { collateralTypeId: number; collateralGroupTypeId: number } {
  return (
    record(value) &&
    Number.isSafeInteger(value.collateralTypeId) &&
    Number.isSafeInteger(value.collateralGroupTypeId) &&
    Number(value.collateralGroupTypeId) >= 1
  );
}
function isRow(row: unknown): row is CollateralGroupRow {
  return (
    record(row) &&
    Number.isSafeInteger(row.collateralTypeId) &&
    typeof row.collateralTypeName === 'string' &&
    typeof row.collateralTypeCode === 'string' &&
    (row.collateralGroupTypeId == null || Number.isSafeInteger(row.collateralGroupTypeId)) &&
    (row.collateralGroupTypeName == null || typeof row.collateralGroupTypeName === 'string')
  );
}
export function parseCollateralRows(body: unknown): CollateralGroupRow[] {
  const rows = record(body) ? (body.content ?? body.collateralTypeAlongWithGroupTypeList) : undefined;
  if (!Array.isArray(rows) || !rows.every(isRow)) throw new Error(messages.collateral.invalidData);
  return rows;
}

export function parseCollateralPage(body: unknown) {
  const content = parseCollateralRows(body);
  const page = record(body) && record(body.page) ? body.page : body;
  if (!record(page)) throw new Error(messages.collateral.invalidData);
  const { totalElements, totalPages } = page;
  if (
    typeof totalElements !== 'number' ||
    !Number.isSafeInteger(totalElements) ||
    totalElements < content.length ||
    typeof totalPages !== 'number' ||
    !Number.isSafeInteger(totalPages) ||
    totalPages < 0
  ) {
    throw new Error(messages.collateral.invalidData);
  }
  return { content, page: { totalElements, totalPages } };
}

export async function fetchCollateralTypes(signal: AbortSignal) {
  const rows: CollateralGroupRow[] = [];
  let page = 0;
  let totalPages: number;
  do {
    const response = await axiosInstance.get<unknown>(collateralListUrl, { params: { page, size: 100 }, signal });
    const result = parseCollateralPage(response.data);
    rows.push(...result.content);
    totalPages = result.page.totalPages;
    page++;
  } while (page < totalPages);
  return rows;
}

export function createCollateralTableClient(onRead?: (status: 'success' | 'error') => void, onPage?: (multiple: boolean) => void) {
  let generation = 0;
  return axios.create({
    async adapter(config) {
      if (config.method !== 'get' || config.url !== collateralListUrl) throw new Error('Unsupported collateral list request');
      const request = ++generation;
      try {
        const response = await axiosInstance.get<unknown>(collateralListUrl, {
          params: config.params,
          ...(config.signal ? { signal: config.signal } : {})
        });
        const data = parseCollateralPage(response.data);
        if (request === generation && !config.signal?.aborted) {
          onPage?.(data.page.totalPages > 1);
          onRead?.('success');
        }
        return { ...response, data };
      } catch (error) {
        if (request === generation && !config.signal?.aborted && !axios.isCancel(error)) onRead?.('error');
        throw error;
      }
    }
  });
}
export const collateralTableClient = createCollateralTableClient();

export async function addCollateralGroup(collateralTypeId: number, collateralGroupTypeId: number): Promise<boolean> {
  if (!validCollateralInput({ collateralTypeId, collateralGroupTypeId })) throw new Error(messages.collateral.invalidData);
  const { data } = await axiosInstance.post<unknown>(`${base}/add-collateral-type-to-group-type-message`, {
    collateralTypeAlongWithGroupTypeList: [{ collateralTypeId, collateralGroupTypeId }]
  });
  if (!record(data) || typeof data.isSuccess !== 'boolean') throw new Error(messages.collateral.unknownOutcome);
  return data.isSuccess;
}

export async function saveCollateral(payload: unknown): Promise<boolean> {
  if (!validCollateralInput(payload)) throw new Error(messages.collateral.invalidData);
  return addCollateralGroup(payload.collateralTypeId, payload.collateralGroupTypeId);
}
