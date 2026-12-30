import { mount, flushPromises } from '@vue/test-utils';
import { it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { VTextField, VSelect } from 'vuetify/components';
import { AppForm } from '@amirjalili1374/ui-kit/forms';
import { MoneyInput } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import ApprovalRegistration from './ApprovalRegistration.vue';
import ApprovalReview from './ApprovalReview.vue';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const product = {
  facilityId: 54,
  contractId: 22,
  contractTitle: 'C',
  contractCode: '009',
  facilityCode: '300',
  currencyCode: 'IRR',
  title: 'F'
};
const m = messages.registration;
async function render() {
  http.post.mockReset();
  http.get.mockImplementation(async (url: string) => {
    if (url.includes('business-date')) return { data: { currentBusinessDate: '2026-03-05 00:00:00.0' } };
    if (url.endsWith('get-facility-info')) return { data: { facilityDTO: { ...product, instalmentFlag: true } } };
    if (url.endsWith('get-credit-risk-grade')) return { data: { grade: 'B2' } };
    if (url.endsWith('calculate-exp-date')) return { data: { expDate: '2026-04-05' } };
    return { data: { dueDate: '2026-09-10', loanDurationDay: 186 } };
  });
  const wrapper = mount(ApprovalRegistration, {
    global: {
      plugins: [createPinia(), createVuetify()],
      stubs: {
        ContractFacilitySelector: true,
        CustomerLookup: true,
        CustomerAccountSelector: true,
        LookupField: true,
        ApprovalReview: true
      }
    }
  });
  await flushPromises();
  wrapper.getComponent({ name: 'CustomerLookup' }).vm.$emit('update:modelValue', { id: 5, externalRef: 43, name: 'A' });
  wrapper.getComponent({ name: 'ContractFacilitySelector' }).vm.$emit('update:modelValue', product);
  await flushPromises();
  wrapper.getComponent({ name: 'CustomerAccountSelector' }).vm.$emit('update:modelValue', { code: '0012' });
  wrapper.getComponent(VSelect).vm.$emit('update:modelValue', 'INDIVIDUAL');
  for (const field of wrapper.findAllComponents(VTextField)) {
    if (
      [
        messages.inquiry.iranScore,
        m.unit,
        m.count,
        m.item,
        m.requestNumber,
        m.requestId,
        m.numberOfDaysInYear,
        m.approvalNumber,
        m.approvalTypeId,
        m.decisionRefId,
        m.committeeResultTypeId,
        m.validityGracePeriod,
        m.interestRate,
        m.month,
        m.sectionTypeId,
        m.goalId,
        m.cityCode,
        m.subActivityId
      ].includes(String(field.props('label')))
    )
      field.vm.$emit('update:modelValue', '۲');
  }
  for (const field of wrapper.findAllComponents(MoneyInput))
    field.vm.$emit('update:modelValue', field.props('label') === m.price ? 250000 : 500000);
  for (const lookup of wrapper.findAllComponents({ name: 'LookupField' }))
    lookup.vm.$emit('update:modelValue', { id: 14, code: '1', description: 'D' });
  await flushPromises();
  await wrapper.getComponent(AppForm).vm.submit();
  await flushPromises();
  expect(http.post).not.toHaveBeenCalled();
  expect(wrapper.findComponent(ApprovalReview).exists(), wrapper.text().slice(-300)).toBe(true);
  return wrapper;
}
it('reviews before sending and prevents two simultaneous confirmations', async () => {
  const wrapper = await render();
  http.post.mockResolvedValue({ data: { operationFlag: true, loanFileNumber: 123 } });
  const review = wrapper.getComponent(ApprovalReview);
  review.vm.$emit('confirm');
  review.vm.$emit('confirm');
  await flushPromises();
  expect(http.post).toHaveBeenCalledTimes(1);
  expect(wrapper.emitted('registered')).toEqual([['123']]);
  wrapper.unmount();
});
it('prevents a blind retry when the outcome is unknown', async () => {
  const wrapper = await render();
  http.post.mockResolvedValue({ data: {} });
  wrapper.getComponent(ApprovalReview).vm.$emit('confirm');
  await flushPromises();
  expect(wrapper.text()).toContain(messages.lending.failed);
  expect(wrapper.emitted('registered')).toBeUndefined();
  expect(wrapper.getComponent(AppForm).props('hideActions')).toBe(true);
  wrapper.unmount();
});
