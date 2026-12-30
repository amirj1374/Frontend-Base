import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import { describe, it, vi, expect } from 'vitest';
import { createPinia } from 'pinia';
import vuetify from '@/plugins/vuetify';
import FacilityManagement from './FacilityManagement.vue';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import { messages } from '@/messages';
const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
vi.mock('@/navigation/useAppNavigation', () => ({ useAppNavigation: () => ({ trail: ref([]) }) }));
vi.mock('@amirjalili1374/ui-kit/inputs', () => ({ MoneyInput: { template: '<input />' }, ShamsiDatePicker: { template: '<input />' } }));
const rows = [
  {
    contractId: 101,
    contractCode: '009',
    contractDescription: 'مرابحه',
    facilityCode: '1',
    title: 'قدیمی',
    activeFlag: false,
    financialProfileId: 9
  },
  {
    contractId: 101,
    contractCode: '009',
    contractDescription: 'مرابحه',
    facilityCode: '2',
    title: 'جاری',
    activeFlag: true,
    financialProfileId: 8
  }
];
describe('Lending product lookup', () => {
  it('paginates through the server and opens the Atlas create form only from the toolbar', async () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { width: 1024, height: 768, offsetLeft: 0, offsetTop: 0 }));
    const first = Array.from({ length: 10 }, (_, i) => ({ ...rows[0], facilityCode: String(i + 10) }));
    const page = { totalPages: 2, totalElements: 11 };
    http.post
      .mockReset()
      .mockResolvedValueOnce({ data: { content: first, page }, status: 200 })
      .mockResolvedValueOnce({ data: { content: [rows[1]], page }, status: 200 });
    http.get.mockImplementation(async (url: string) => ({
      data: url.includes('collateral')
        ? { content: [], page: { totalPages: 0, totalElements: 0 } }
        : {
            contractFacilityDto: { lendingContractFacility: [{ code: '009', description: 'مرابحه', facilityDTOS: rows }] },
            accountTypes: [],
            fundsSubSystemList: []
          }
    }));
    const wrapper = mount(FacilityManagement, { global: { plugins: [createPinia(), vuetify] } });
    try {
      await flushPromises();
      const table = wrapper.getComponent(AtlasTable);
      expect(table.props()).toMatchObject({ dataMode: 'server', pageSize: 10, createForm: { title: messages.lending.create } });
      expect(http.post).toHaveBeenCalledWith(
        '/api/v1/lending/facility/lookup-facility',
        { arguments: [] },
        expect.objectContaining({ params: { page: 0, size: 10 } })
      );
      expect(wrapper.findAll('tbody tr')).toHaveLength(10);
      wrapper.getComponent({ name: 'VPagination' }).vm.$emit('update:modelValue', 2);
      await vi.waitFor(() => expect(http.post.mock.calls[1]?.[2].params).toEqual({ page: 1, size: 10 }));
      await flushPromises();
      expect(wrapper.get('tbody').text()).toContain(rows[1].title);
      expect(http.get).not.toHaveBeenCalled();
      http.post.mockResolvedValueOnce({ data: { content: [rows[1]], page: { totalPages: 1, totalElements: 1 } }, status: 200 });
      await wrapper.findAll('.action-buttons button')[1].trigger('click');
      await flushPromises();
      wrapper.getComponent({ name: 'FacilityFilter' }).vm.$emit('apply', { facilityCode: '2' });
      await vi.waitFor(() =>
        expect(http.post.mock.calls[2]?.[1]).toEqual({
          arguments: [{ name: 'facilityCode', value: '2', valueType: 'string', operatorType: '=' }]
        })
      );
      expect(http.post.mock.calls[2][2].params).toEqual({ page: 0, size: 10 });
      await wrapper.get('.action-buttons button').trigger('click');
      await flushPromises();
      expect(wrapper.getComponent({ name: 'FacilityForm' }).props('mode')).toBe('create');
      expect(wrapper.getComponent({ name: 'FormNotice' }).text()).toContain(messages.lending.catalogHint);
      const form = wrapper.getComponent({ name: 'FacilityForm' });
      const profile = form.getComponent({ name: 'LookupField' });
      expect(profile.props()).toMatchObject({ apiUrl: '/api/v1/lending/vouchermanagement/get-financial-profile-list', browseOnly: true });
      profile.vm.$emit('update:modelValue', { id: 17, title: 'selected', code: 5 });
      await flushPromises();
      expect(profile.props('modelValue')).toMatchObject({ id: 17, title: 'selected' });
      const add = form.findAll('button').find((btn) => btn.text() === messages.lending.add)!;
      await add.trigger('click');
      const coverage = () => form.findAll('.v-text-field').filter((field) => field.text().includes(messages.lending.principalRatio));
      const input = coverage()[0].get('input').element;
      await add.trigger('click');
      expect(coverage()).toHaveLength(2);
      expect(
        form
          .findAllComponents({ name: 'LookupField' })
          .filter((f) => f.props('apiUrl') === '/api/v1/lending/collateral/get-all-active-collateral-type-list-for-lending-msg')
      ).toHaveLength(2);
      const highlighted = form.findAll('[data-new-collateral]');
      expect(highlighted).toHaveLength(1);
      expect(highlighted[0].text()).toContain(messages.lending.collateralHint);
      expect(highlighted[0].get('input').element).toBe(document.activeElement);
      expect(highlighted[0].element.contains(coverage()[0].element)).toBe(true);
      expect(coverage()[1].get('input').element).toBe(input);
      const body = input.closest<HTMLElement>('.adaptive-dialog > .v-card-text')!;
      Object.defineProperties(body, { clientHeight: { value: 300 }, scrollHeight: { value: 1400 } });
      input.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true, bubbles: true }));
      expect(body.scrollTop).toBe(120);
      expect(http.post).toHaveBeenCalledTimes(3);
    } finally {
      wrapper.unmount();
      vi.unstubAllGlobals();
    }
  });
});
