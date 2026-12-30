import { mount, flushPromises } from '@vue/test-utils';
import { it, expect, vi } from 'vitest';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { VBtn } from 'vuetify/components';
import LoanInquiry from './LoanInquiry.vue';
import { inquirySections } from './inquirySections';
import { messages } from '@/messages';
import { formatPersianDate } from '@/forms/persianDate';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
const m = messages.inquiry;
const file = { loanFileNumber: 123 };
it('keeps approval details read only and displays dates, zero, false and repeated items', () => {
  const groups = inquirySections('approval', file, {
    requestInfoDTO: { isCoLoan: false },
    approvalDTO: { approvalDate: '2026-03-04 00:00:00.0', sap: { iranCreditRatingRating: 'B2' } },
    payeshInfoDTO: { isPayeshEnabled: false },
    goodsDTOList: [{ goodsType: 'x' }, { goodsType: 'y' }],
    loanStepsAndOptionDTO: { interestRate: 0 }
  });
  const values = groups.flatMap((g) => g.rows.flat().map((f) => f.value));
  expect(values).toEqual(expect.arrayContaining(['0', m.no, 'B2', formatPersianDate('2026-03-04'), 'x', 'y']));
  expect(groups.find((g) => g.id === 'goods')?.rows).toHaveLength(2);
});
it('does not request an approval on selection and ignores late responses when changing files', async () => {
  const wrapper = mount(LoanInquiry, { global: { plugins: [createPinia(), createVuetify()], stubs: { LoanFileLookup: true } } });
  const choose = (loanFileNumber: number) =>
    wrapper.getComponent({ name: 'LoanFileLookup' }).vm.$emit('update:modelValue', { loanFileNumber });
  const click = async (label: string) =>
    wrapper
      .findAllComponents(VBtn)
      .find((b) => b.text().includes(label))!
      .trigger('click');
  choose(123);
  await flushPromises();
  expect(http.post).not.toHaveBeenCalled();
  let finish!: (value: unknown) => void;
  http.post.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    })
  );
  await click(m.approval);
  choose(124);
  await flushPromises();
  expect(http.post.mock.calls[0][2].signal.aborted).toBe(true);
  finish({ data: { approvalDTO: { approvalNumber: 111111 } } });
  await flushPromises();
  expect(wrapper.text()).not.toContain('111111');
  http.get.mockResolvedValue({ data: { loanFileDTO: { loanFileNumber: 124, customerTitle: 'demo-name', principalDebitRemain: 0 } } });
  await click(m.loan);
  await flushPromises();
  expect(wrapper.text()).toContain('demo-name');
  expect(wrapper.text()).toContain(m.principal);
  expect(http.get).toHaveBeenCalledTimes(1);
  wrapper.unmount();
});
