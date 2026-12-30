import { mount, flushPromises } from '@vue/test-utils';
import { it, expect, vi } from 'vitest';
import { createVuetify } from 'vuetify';
import { createPinia } from 'pinia';
import { installTableClient } from '@/app/tableClient';
import CustomerLookup from './CustomerLookup.vue';
import CustomerAccountSelector from './CustomerAccountSelector.vue';
import { messages } from '@/messages';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
function options() {
  return {
    plugins: [createPinia(), createVuetify(), installTableClient],
    stubs: { VNavigationDrawer: { template: '<div><slot /></div>' } }
  };
}
it('cancels the previous number when edited during a customer lookup', async () => {
  let finish!: (value: unknown) => void;
  http.get.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    })
  );
  const wrapper = mount(CustomerLookup, { props: { modelValue: null }, global: options() });
  const input = wrapper.get('input');
  await input.setValue('۴۳');
  expect(http.post).not.toHaveBeenCalled();
  await input.trigger('keydown.enter');
  const signal = http.get.mock.calls[0][1].signal;
  await input.setValue('44');
  expect(signal.aborted).toBe(true);
  finish({ data: {} });
  await flushPromises();
  expect(wrapper.text()).not.toContain(messages.approval.notFound);
  wrapper.unmount();
});
it.each(['IRR', 'USD', undefined])('checks currency before emitting an account (%s)', async (currencyCode) => {
  http.get.mockReset().mockResolvedValue({ data: { collateralAcountInfoDTO: { currencyCode } } });
  const wrapper = mount(CustomerAccountSelector, {
    props: {
      modelValue: null,
      customerId: 3,
      product: { contractId: 8, contractTitle: 'C', contractCode: '3', facilityId: 9, facilityCode: '4', title: 'F', currencyCode: 'IRR' }
    },
    global: options()
  });
  const account = { code: '0012' };
  wrapper.getComponent({ name: 'LookupField' }).vm.$emit('update:modelValue', account);
  await flushPromises();
  expect(http.get).toHaveBeenCalledWith(
    '/api/v1/lending/collateral/get-account-info-msg',
    expect.objectContaining({ params: { externalRef: '0012' } })
  );
  if (currencyCode === 'IRR') expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([account]);
  else {
    expect(wrapper.emitted('update:modelValue')?.flat().filter(Boolean) ?? []).toEqual([]);
    expect(wrapper.text()).toContain(currencyCode ? messages.registration.currencyError : messages.registration.currencyUnknown);
  }
  wrapper.unmount();
});
it('opens an account table with code-only rows and clears selection when customer changes', async () => {
  const account = { code: '00012', description: 'account' };
  http.post.mockResolvedValue({ data: { content: [account], page: { number: 0, totalElements: 1, totalPages: 1, size: 10 } } });
  const wrapper = mount(CustomerAccountSelector, {
    props: {
      modelValue: account,
      customerId: 3,
      product: { contractId: 8, contractTitle: 'C', contractCode: '3', facilityId: 9, facilityCode: '4', title: 'F', currencyCode: 'IRR' }
    },
    global: options()
  });
  await wrapper.get('input').trigger('keydown.enter');
  await flushPromises();
  expect(wrapper.text()).toContain('00012');
  await wrapper.setProps({ customerId: 4 });
  expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
  expect(wrapper.text()).not.toContain('00012');
  wrapper.unmount();
});
