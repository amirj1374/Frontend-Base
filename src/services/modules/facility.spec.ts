import { beforeEach, describe, it, expect, vi } from 'vitest';
import {
  readBasicInfo,
  saveBasicInfo,
  showFacility,
  saveFacility,
  catalog,
  financialYear,
  productsForContract,
  type BasicInfo
} from './facility';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const root = '/api/v1/lending/facility/';
const info: BasicInfo = {
  contractCode: '200',
  facilityCode: '123',
  year: 1404,
  suspensionPeriodMonths: 3,
  annualLimitAmount: 5000,
  factoringFacilityBasicInfoDTO: {
    customerCreditLimitForMOI: 45,
    customerCreditLimitForPBO: 55,
    commissionRateForProductSupplying: 0.1234,
    commissionRateForServiceSupplying: 2
  }
};
describe('WPF facility gateway', () => {
  beforeEach(() => vi.resetAllMocks());
  it('resolves the contract from lookup without loading an inactive product', async () => {
    const contract = {
      description: 'عقد',
      code: '200',
      facilityDTOS: [{ title: 'محصول', facilityCode: '123', contractCode: '200', contractId: 11 }]
    };
    http.get
      .mockResolvedValueOnce({
        data: {
          contractFacilityDto: {
            lendingContractFacility: [
              {
                ...contract,
                facilityDTOS: [
                  { activeFlag: false, facilityCode: '99' },
                  { activeFlag: true, facilityCode: '123' }
                ]
              }
            ]
          }
        }
      })
      .mockResolvedValueOnce({ data: { facilityDTO: contract.facilityDTOS[0] } });
    http.get.mockResolvedValueOnce({ data: { facilityDTOList: contract.facilityDTOS } });
    const rows = await catalog();
    expect(rows).toHaveLength(1);
    expect(await productsForContract(rows[0])).toEqual(contract.facilityDTOS);
    expect(http.get).toHaveBeenNthCalledWith(2, root + 'get-facility-info', { params: { facilityCode: '123' } });
    expect(http.get).toHaveBeenLastCalledWith(root + 'get-facility-list-for-contract', { params: { contractId: 11 } });
  });
  it('uses the Jalali year of the Core business day', async () => {
    http.get.mockResolvedValue({ data: { currentBusinessDate: '2025-03-22 00:00:00.0' } });
    expect(await financialYear()).toBe(1404);
  });
  it('accepts empty 200 or null DTO without treating malformed data as a new record', async () => {
    http.post
      .mockResolvedValueOnce({ data: { facilityBasicInfoResponseDTO: null } })
      .mockResolvedValueOnce({ status: 200, data: {} })
      .mockResolvedValueOnce({ status: 200, data: { currentBusinessDate: '2026-12-29 00:00:00.0', message: 'خطا' } })
      .mockResolvedValueOnce({ data: { facilityBasicInfoResponseDTO: { ...info, id: 2, contractCode: '150' } } });
    expect(await readBasicInfo('123')).toBeNull();
    expect(await readBasicInfo('123')).toBeNull();
    await expect(readBasicInfo('123')).rejects.toThrow();
    await expect(readBasicInfo('123')).rejects.toThrow();
  });
  it('selects registration or edit by the active record id', async () => {
    http.post.mockResolvedValue({ data: { operationFlag: true } });
    await saveBasicInfo(info);
    await saveBasicInfo({ ...info, id: 42 });
    expect(http.post).toHaveBeenNthCalledWith(1, root + 'register-facility-basic-info', { facilityBasicInfoRequestDTO: info });
    expect(http.post).toHaveBeenNthCalledWith(2, root + 'edit-facility-basic-info', { facilityBasicInfoRequestDTO: { ...info, id: 42 } });
  });
  it('rejects mismatched details and ambiguous confirmations', async () => {
    http.get.mockResolvedValue({ data: { facilityDTO: { facilityCode: '9', title: 'محصول', contractId: 5 } } });
    await expect(showFacility('123')).rejects.toThrow();
    http.post.mockResolvedValue({ data: { message: 'پاسخ' } });
    await expect(saveFacility({}, false)).rejects.toThrow();
    await expect(saveFacility({}, true)).rejects.toThrow();
    await expect(saveBasicInfo(info)).rejects.toThrow();
  });
  it('keeps register and edit envelopes separate', async () => {
    const dto = { title: 'محصول', contractId: 5 };
    http.post.mockResolvedValueOnce({ data: { facilityCode: '12' } }).mockResolvedValueOnce({ data: { operationFlag: true } });
    expect(await saveFacility(dto, false)).toBe('12');
    expect(await saveFacility({ ...dto, facilityCode: '12' }, true)).toBe('12');
    expect(http.post).toHaveBeenCalledWith(root + 'register-facility', { facilityDTO: dto });
    expect(http.post).toHaveBeenCalledWith(root + 'edit-facility', { facilityDTO: { ...dto, facilityCode: '12' } });
  });
});
