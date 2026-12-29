import axios from 'axios';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  addCollateralGroup,
  createCollateralTableClient,
  collateralListUrl,
  parseCollateralPage,
  parseCollateralRows,
  fetchCollateralTypes
} from './collateral';
import { showErrorToast, errorToast } from '@/errors/errorToast';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const row = { collateralTypeId: 0, collateralTypeName: 'A', collateralTypeCode: '001', collateralGroupTypeId: null };
const body = (...rows: unknown[]) => ({ collateralTypeAlongWithGroupTypeList: rows });
beforeEach(() => vi.clearAllMocks());
describe('collateral contracts', () => {
  it('rejects missing or inconsistent pagination totals', () => {
    expect(() => parseCollateralPage(body(row))).toThrow();
    expect(() => parseCollateralPage({ content: [row], page: { totalElements: 0, totalPages: 0 } })).toThrow();
  });
  it('loads all pages for the editor with cancellation support', async () => {
    const { signal } = new AbortController();
    const page = { totalElements: 2, totalPages: 2 };
    const next = { ...row, collateralTypeId: 1 };
    http.get.mockResolvedValueOnce({ data: { ...body(row), page } }).mockResolvedValueOnce({ data: { content: [next], page } });
    expect(await fetchCollateralTypes(signal)).toEqual([row, next]);
    expect(http.get).toHaveBeenNthCalledWith(2, collateralListUrl, { params: { page: 1, size: 100 }, signal });
  });
  it('accepts empty and nullable rows and preserves string codes', () => {
    expect(parseCollateralRows(body())).toEqual([]);
    expect(parseCollateralRows(body(row))).toEqual([row]);
  });
  it.each([
    null,
    {},
    body(null),
    body({ ...row, collateralTypeId: '1' }),
    body({ ...row, collateralTypeName: null }),
    body({ ...row, collateralTypeCode: 1 }),
    body({ ...row, collateralGroupTypeId: 0.5 }),
    body({ ...row, collateralGroupTypeName: 2 })
  ])('rejects malformed response %#', (value) => {
    expect(() => parseCollateralRows(value)).toThrow();
  });
  it.each([
    [NaN, 1],
    [0, 0],
    [1, 1.1],
    [12, Infinity],
    [Number.MAX_SAFE_INTEGER + 1, 2]
  ])('rejects invalid writes %s %s', async (type, group) => {
    await expect(addCollateralGroup(type, group)).rejects.toThrow();
    expect(http.post).not.toHaveBeenCalled();
  });
  it('rejects ambiguous success values', async () => {
    http.post.mockResolvedValueOnce({ data: { isSuccess: 'true' } });
    await expect(addCollateralGroup(0, 1)).rejects.toThrow();
  });
  it('forwards cancellation without a read failure or network toast', async () => {
    const read = vi.fn();
    const controller = new AbortController();
    http.get.mockImplementationOnce(async (_url, config) => {
      expect(config.signal).toBe(controller.signal);
      controller.abort();
      throw new axios.CanceledError();
    });
    const previous = errorToast.sequence.value;
    const result = await createCollateralTableClient(read).get(collateralListUrl, { signal: controller.signal }).catch(showErrorToast);
    expect(result).toMatchObject({ kind: 'cancelled', retryable: false });
    expect(read).not.toHaveBeenCalled();
    expect(errorToast.sequence.value).toBe(previous);
  });
});
