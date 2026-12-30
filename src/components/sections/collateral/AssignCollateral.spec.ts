import { mount, flushPromises } from '@vue/test-utils';
import { it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { VTextField } from 'vuetify/components';
import { MoneyInput } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import AssignCollateral from './AssignCollateral.vue';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const m = messages.pledge;
async function render() {
  http.post.mockReset();
  http.get.mockImplementation(async (url: string) =>
    url.includes('get-loan-info')
      ? { data: { loanFileInfoDTO: { customerName: 'A', currencyCode: 'IRR' } } }
      : { data: { customerCollateralDTO: { currencyCode: 'IRR', collateralCode: 91, collateralType: 7, remainMortgagedAmount: 10 } } }
  );
  const wrapper = mount(AssignCollateral, {
    global: {
      plugins: [createPinia(), createVuetify()],
      stubs: {
        LoanFileLookup: true,
        AtlasTable: true,
        VDialog: { props: ['modelValue'], template: '<div v-if="modelValue"><slot/></div>' }
      }
    }
  });
  const file = wrapper.getComponent({ name: 'LoanFileLookup' });
  file.vm.$emit('update:modelValue', { loanFileNumber: 8 });
  await flushPromises();
  const click = async (label: string) => {
    await wrapper
      .findAll('button')
      .find((btn) => btn.text() === label)!
      .trigger('click');
    await flushPromises();
  };
  wrapper
    .findAllComponents(VTextField)
    .find((f) => f.props('label') === m.code)!
    .vm.$emit('update:modelValue', '۹۱');
  await flushPromises();
  await click(m.search);
  wrapper.getComponent(MoneyInput).vm.$emit('update:modelValue', 10);
  await flushPromises();
  await click(m.add);
  expect(wrapper.text()).toContain(m.remove);
  return { wrapper, click, file };
}
it('reviews before sending a single assignment and locks an unknown result', async () => {
  const { wrapper, click } = await render();
  expect(http.post).not.toHaveBeenCalled();
  http.post.mockResolvedValueOnce({ data: { operationFlag: true, calculateRemainAmountToLoan: 0 } }).mockRejectedValueOnce(Error());
  await click(m.preview);
  expect(http.post).toHaveBeenCalledTimes(1);
  await click(m.confirm);
  expect(http.post).toHaveBeenCalledTimes(2);
  expect(wrapper.text()).toContain(messages.lending.failed);
  expect(wrapper.text()).not.toContain(m.confirm);
  wrapper.unmount();
});
it('discards the draft when the file changes', async () => {
  const { wrapper, file } = await render();
  file.vm.$emit('update:modelValue', { loanFileNumber: 9 });
  await flushPromises();
  expect(wrapper.text()).not.toContain(m.remove);
  expect(http.post).not.toHaveBeenCalled();
  wrapper.unmount();
});
