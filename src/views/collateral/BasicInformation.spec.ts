import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createVuetify } from 'vuetify';
import BasicInformation from './BasicInformation.vue';

const service = vi.hoisted(() => ({ get: vi.fn(), add: vi.fn() }));
vi.mock('@/services/modules/collateral', () => ({ getCollateralGroups: service.get, addCollateralGroup: service.add }));
vi.mock('@/navigation/useAppNavigation', () => ({ useAppNavigation: () => ({ trail: ref([]) }) }));
vi.mock('@amirjalili1374/ui-kit', () => ({
  BaseBreadcrumb: defineComponent({ template: '<div />' }),
  CustomDataTableV2: defineComponent({
    name: 'CustomDataTableV2',
    props: ['items', 'formProps', 'formSubmitting'],
    emits: ['form-submit', 'form-open'],
    setup(_props, { expose }) {
      expose({ closeDialog: vi.fn() });
      return {};
    },
    template: '<div />'
  }),
  AppForm: defineComponent({ template: '<div />' }),
  FormSection: defineComponent({ template: '<div />' })
}));
describe('BasicInformation', () => {
  beforeEach(() => {
    service.get.mockReset().mockResolvedValue([{ collateralTypeId: 1, collateralTypeName: 'نوع', collateralTypeCode: '1' }]);
    service.add.mockReset();
  });
  it('loads records and refreshes after a successful form event', async () => {
    service.add.mockResolvedValue(true);
    const wrapper = mount(BasicInformation, { global: { plugins: [createVuetify()] } });
    await flushPromises();
    const table = wrapper.findComponent({ name: 'CustomDataTableV2' });
    expect(table.props('items')).toHaveLength(1);
    table.vm.$emit('form-submit', { collateralTypeId: 1, collateralGroupTypeId: 3 });
    await flushPromises();
    expect(service.add).toHaveBeenCalledWith(1, 3);
    expect(service.get).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });
  it('keeps form open and shows an error when the service rejects the operation', async () => {
    service.add.mockResolvedValue(false);
    const wrapper = mount(BasicInformation, { global: { plugins: [createVuetify()] } });
    await flushPromises();
    const table = wrapper.findComponent({ name: 'CustomDataTableV2' });
    table.vm.$emit('form-submit', { collateralTypeId: 1, collateralGroupTypeId: 3 });
    await flushPromises();
    expect(table.props('formProps').formError).toBeTruthy();
    expect(service.get).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });
});
