import { mount, flushPromises } from '@vue/test-utils';
import { it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { VTextField } from 'vuetify/components';
import PersianDateField from '@/components/common/PersianDateField.vue';
import { createVuetify } from 'vuetify';
import { messages } from '@/messages';
import RegisterCollateral from './RegisterCollateral.vue';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
it('binds only the selected instrument and rejects unsupported types before fetching a rate', async () => {
  http.get.mockResolvedValue({ data: { maxAbleToMortgage: 80 } });
  const wrapper = mount(RegisterCollateral, {
    global: { plugins: [createPinia(), createVuetify()], stubs: { LookupField: true, CustomerLookup: true } }
  });
  const choose = async (collateralTypeCode: number) => {
    wrapper.getComponent({ name: 'LookupField' }).vm.$emit('update:modelValue', { collateralTypeCode, id: 9, description: 'A' });
    await flushPromises();
  };
  await choose(1);
  expect(wrapper.text()).toContain(messages.pledge.first);
  await choose(10);
  expect(wrapper.text()).toContain(messages.pledge.contractNumber);
  expect(wrapper.text()).not.toContain(messages.pledge.first);
  await choose(11);
  expect(wrapper.text()).toContain(messages.specialist.lookup);
  await choose(210);
  expect(wrapper.text()).toContain(messages.specialist.registrationPlauqeNumber);
  await choose(9);
  expect(wrapper.text()).toContain(messages.specialist.bnkGuarNo);
  await choose(112);
  expect(wrapper.text()).toContain(messages.specialist.electronicCheque);
  expect(http.get).toHaveBeenCalledTimes(5);
  expect(http.post).not.toHaveBeenCalled();
  wrapper.unmount();
});
it('reviews the selected estate and submits the appraisal only after confirmation', async () => {
  http.get.mockResolvedValue({ data: { maxAbleToMortgage: 75 } });
  http.post.mockReset().mockResolvedValue({ data: { collateralCode: 91 } });
  const wrapper = mount(RegisterCollateral, {
    global: {
      plugins: [createPinia(), createVuetify()],
      stubs: {
        LookupField: true,
        CustomerLookup: true,
        VDialog: { props: ['modelValue'], template: '<div v-if="modelValue"><slot/></div>' }
      }
    }
  });
  wrapper.getComponent({ name: 'CustomerLookup' }).vm.$emit('update:modelValue', { id: 4, externalRef: 43, name: 'A' });
  wrapper.getComponent({ name: 'LookupField' }).vm.$emit('update:modelValue', { collateralTypeCode: 210, id: 9, description: 'E' });
  await flushPromises();
  for (const input of wrapper.findAllComponents(VTextField)) {
    if (input.props('label') === messages.specialist.registrationPlauqeNumber) input.vm.$emit('update:modelValue', '001');
    if (input.props('label') === messages.specialist.estateAddress) input.vm.$emit('update:modelValue', 'A');
  }
  wrapper.getComponent(PersianDateField).vm.$emit('update:modelValue', '2026-04-04');
  wrapper.getComponent(MoneyInput).vm.$emit('update:modelValue', 100);
  await flushPromises();
  await wrapper.get('[data-test="app-form-submit"]').trigger('click');
  await flushPromises();
  expect(http.post).not.toHaveBeenCalled();
  expect(wrapper.text()).toContain(messages.pledge.confirm);
  await wrapper
    .findAll('button')
    .find((b) => b.text() === messages.pledge.confirm)!
    .trigger('click');
  await flushPromises();
  expect(http.post).toHaveBeenCalledTimes(1);
  expect(http.post.mock.calls[0][1].collateralDTO).toMatchObject({
    customerId: 43,
    totalAmount: 100,
    ableToMortgageAmount: 75,
    estateDTO: { registrationPlauqeNumber: '001' },
    collateralExpertEvaluationDTOList: [{ expertValue: 100 }]
  });
  wrapper.unmount();
});
