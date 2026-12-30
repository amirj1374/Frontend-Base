import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { describe, it, vi, expect } from 'vitest';
import { useFacilityOptions } from './useFacilityOptions';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
describe('useFacilityOptions', () => {
  it('uses the contract key, ignores inactive product options and sends no mutation', async () => {
    http.get.mockImplementation(async (url: string) => ({
      data: url.includes('collateral')
        ? { content: [], page: { totalPages: 0, totalElements: 0 } }
        : { bankContractTypeList: [], accountTypes: [], fundsSubSystemList: [] }
    }));
    const product = {
      contractId: 101,
      contractCode: '009',
      contractDescription: 'مرابحه',
      facilityCode: '1',
      title: 'قدیمی',
      activeFlag: false,
      financialProfileId: 9,
      interestCalculationMethodIdList: [12]
    };
    const rows = [
      product,
      { ...product, facilityCode: '2', activeFlag: true, financialProfileId: 8, interestCalculationMethodIdList: [25] }
    ];
    const wrapper = mount(
      defineComponent({
        setup() {
          return useFacilityOptions({});
        },
        template: '<div/>'
      })
    );
    const id = await wrapper.vm.resolve({ description: 'مرابحه', code: '009', facilityDTOS: rows });
    expect(id).toBe(101);
    expect(wrapper.vm.lookups.methods).toEqual([25]);
    expect(wrapper.vm.lookups).not.toHaveProperty('profile');
    expect(http.get).toHaveBeenCalledWith('/api/v1/lending/approval/get-bank-contract-type-list', { params: { contractId: 101 } });
    expect(http.post).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
