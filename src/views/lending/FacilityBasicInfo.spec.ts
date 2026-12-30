import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import { describe, it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { AppForm } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
import FacilityBasicInfo from './FacilityBasicInfo.vue';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
vi.mock('@/navigation/useAppNavigation', () => ({ useAppNavigation: () => ({ trail: ref([]) }) }));
vi.mock('@amirjalili1374/ui-kit/inputs', () => ({
  MoneyInput: { name: 'MoneyInput', props: ['modelValue', 'disabled'], template: '<input />' }
}));
const item = { contractId: 1, contractCode: '200', facilityCode: '11', title: 'محصول' };
const terms = {
  customerCreditLimitForMOI: 20,
  customerCreditLimitForPBO: 80,
  commissionRateForProductSupplying: 1.1012,
  commissionRateForServiceSupplying: 0
};
async function render() {
  http.post.mockReset();
  http.get.mockImplementation(async (url: string) => {
    if (url.includes('business-date')) return { data: { currentBusinessDate: '2025-03-22 00:00:00.0' } };
    if (url.includes('list-for-contract')) return { data: { facilityDTOList: [item] } };
    return {
      data: { contractFacilityDto: { lendingContractFacility: [{ code: '200', description: 'عقد نامعین', facilityDTOS: [item] }] } }
    };
  });
  const page = mount(FacilityBasicInfo, { global: { plugins: [createPinia(), createVuetify()] } });
  await flushPromises();
  return page;
}
describe('FacilityBasicInfo', () => {
  it('enables a blank form when the Core returns only the business date', async () => {
    const page = await render();
    http.post.mockResolvedValueOnce({ status: 200, data: { currentBusinessDate: '2026-12-29 00:00:00.0' } });
    page.getComponent({ name: 'VAutocomplete' }).vm.$emit('update:modelValue', '11');
    await flushPromises();
    expect(page.text()).not.toContain(messages.lending.loadFailed);
    expect(page.getComponent({ name: 'MoneyInput' }).props('disabled')).toBe(false);
    expect(http.post).toHaveBeenCalledTimes(1);
    page.unmount();
  });
  it('reads only after selection and writes the current Persian financial year on edit', async () => {
    const page = await render();
    expect(http.post).not.toHaveBeenCalled();
    http.post
      .mockResolvedValueOnce({
        data: {
          facilityBasicInfoResponseDTO: {
            ...item,
            id: 42,
            year: 1403,
            annualLimitAmount: 5000,
            suspensionPeriodMonths: 3,
            factoringFacilityBasicInfoDTO: terms
          }
        }
      })
      .mockResolvedValueOnce({ data: { operationFlag: true } });
    page.getComponent({ name: 'VAutocomplete' }).vm.$emit('update:modelValue', '11');
    await flushPromises();
    expect(http.post).toHaveBeenCalledTimes(1);
    page.getComponent(AppForm).vm.$emit('submit');
    await flushPromises();
    expect(http.post).toHaveBeenLastCalledWith('/api/v1/lending/facility/edit-facility-basic-info', {
      facilityBasicInfoRequestDTO: {
        id: 42,
        year: 1404,
        facilityCode: '11',
        contractCode: '200',
        annualLimitAmount: 5000,
        suspensionPeriodMonths: 3,
        factoringFacilityBasicInfoDTO: terms
      }
    });
    expect(page.text()).toContain(messages.lending.success);
    page.unmount();
  });
  it('does not open a new record after a failed transactional read', async () => {
    const page = await render();
    http.post.mockRejectedValueOnce(Error('timeout'));
    page.getComponent({ name: 'VAutocomplete' }).vm.$emit('update:modelValue', '11');
    await flushPromises();
    const alert = page.get('.v-alert[role="alert"]');
    expect(alert.text()).toContain(messages.lending.loadFailed);
    expect(alert.get('button').text()).toContain(messages.common.retry);
    page.getComponent(AppForm).vm.$emit('submit');
    await flushPromises();
    expect(http.post).toHaveBeenCalledTimes(1);
    page.unmount();
  });
});
