import { mount, flushPromises } from '@vue/test-utils';
import { it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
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
  expect(wrapper.text()).toContain(messages.pledge.unavailable);
  expect(http.get).toHaveBeenCalledTimes(2);
  expect(http.post).not.toHaveBeenCalled();
  wrapper.unmount();
});
