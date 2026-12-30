import { mount, flushPromises } from '@vue/test-utils';
import { it, expect, vi } from 'vitest';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { VBtn, VTextField } from 'vuetify/components';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import { messages } from '@/messages';
import { formatPersianDate } from '@/forms/persianDate';
import CustomerInquiryPage from '@/views/lending/CustomerInquiryPage.vue';
import { inquiryDetails } from './customerInquiryFields';
vi.mock('@/services/axiosInstance', () => ({
  default: { get: vi.fn(async () => ({ data: { content: [], page: { number: 0, totalElements: 0 } } })) }
}));
vi.mock('@/navigation/useAppNavigation', () => ({ useAppNavigation: () => ({ trail: { value: [] } }) }));
it('retains zero, negative flags, Persian dates and nested card details', () => {
  const rows = inquiryDetails({
    guarantorFlag: false,
    loanAmount: 0,
    issuanceDate: '2026-03-19 00:00:00.0',
    creditCardFileObligationInformation: { cardTotalCredit: 5000 }
  }).flatMap((g) => g.fields.map((f) => f.value));
  expect(rows).toEqual(expect.arrayContaining([messages.inquiry.no, '۰', formatPersianDate('2026-03-19'), '۵٬۰۰۰']));
});
it('only mounts the server table after explicit search and clears stale customer results', async () => {
  const w = mount(CustomerInquiryPage, {
    props: { kind: 'obligations' },
    global: { plugins: [createPinia(), createVuetify()], stubs: { BaseBreadcrumb: true, CustomerLookup: true, AtlasTable: true } }
  });
  const button = () => w.findAllComponents(VBtn).find((b) => b.text().includes(messages.customerInquiry.search))!;
  const choose = () => w.getComponent({ name: 'CustomerLookup' }).vm.$emit('update:modelValue', { id: 4, externalRef: 43, name: 'demo' });
  choose();
  await flushPromises();
  expect(button().props('disabled')).toBe(true);
  w.getComponent(VTextField).vm.$emit('update:modelValue', 'X');
  await flushPromises();
  expect(w.findComponent(AtlasTable).exists()).toBe(false);
  await button().trigger('click');
  await flushPromises();
  expect(w.getComponent(AtlasTable).props('pageSize')).toBe(10);
  w.getComponent({ name: 'CustomerLookup' }).vm.$emit('update:modelValue', null);
  await flushPromises();
  expect(w.findComponent(AtlasTable).exists()).toBe(false);
  await w.setProps({ kind: 'guarantees' });
  await flushPromises();
  expect(await w.getComponent(VTextField).vm.validate()).toEqual([]);
  expect(button().props('disabled')).toBe(true);
  choose();
  await flushPromises();
  await button().trigger('click');
  await flushPromises();
  expect(w.getComponent(AtlasTable).props('apiResource')).toContain('get-guarantees-information-by-customer');
  w.unmount();
});
