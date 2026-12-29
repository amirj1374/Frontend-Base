import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import { installTableClient } from '@/app/tableClient';
import { createPinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVuetify } from 'vuetify';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import { collateralListUrl } from '@/services/modules/collateral';
import CollateralGroupForm from '@/components/sections/collateral/CollateralGroupForm.vue';
import { messages } from '@/messages';
import BasicInformation from './BasicInformation.vue';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
vi.mock('@/navigation/useAppNavigation', () => ({ useAppNavigation: () => ({ trail: ref([]) }) }));

async function renderPage() {
  const wrapper = mount(BasicInformation, { global: { plugins: [createPinia(), createVuetify(), installTableClient] } });
  await flushPromises();
  return { wrapper, table: wrapper.getComponent(AtlasTable) };
}

beforeEach(() => {
  vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { width: 1024, height: 768, offsetLeft: 0, offsetTop: 0 }));
});
afterEach(() => vi.unstubAllGlobals());

async function openForm(wrapper: Awaited<ReturnType<typeof renderPage>>['wrapper']) {
  await wrapper.get('.action-buttons button').trigger('click');
  await flushPromises();
  return wrapper.getComponent(CollateralGroupForm);
}

describe('BasicInformation', () => {
  beforeEach(() => {
    http.get.mockReset().mockResolvedValue({
      data: {
        page: { totalElements: 1, totalPages: 1 },
        collateralTypeAlongWithGroupTypeList: [{ collateralTypeId: 1, collateralTypeName: 'Sample', collateralTypeCode: '1' }]
      }
    });
    http.post.mockReset();
  });
  it('shows the backend sort error in the table body and retries the same sort', async () => {
    const { wrapper } = await renderPage();
    try {
      const message = 'مرتب‌سازی روی این ستون امکان‌پذیر نیست.';
      http.get.mockRejectedValueOnce({ response: { status: 400, data: { message } } });
      const header = wrapper.findAll('thead th').find((cell) => cell.text().includes(messages.collateral.type));
      if (!header) throw new Error('Missing type header');
      await header.trigger('click');
      await vi.waitFor(() => expect(wrapper.find('tbody [role="alert"]').exists()).toBe(true));
      const alert = wrapper.get('tbody [role="alert"]');
      expect(alert.text()).toContain(message);
      expect(alert.text()).not.toContain('400');
      expect(wrapper.get('tbody').text()).toContain('Sample');
      await alert.get('button').trigger('click');
      await flushPromises();
      expect(http.get.mock.calls[2][1].params).toEqual({ page: 0, size: 10, sort: 'collateralTypeName,asc' });
      expect(wrapper.find('.data-table-error').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });
  it('keeps headers and shows a safe fallback instead of status or empty state on first load', async () => {
    http.get.mockRejectedValueOnce({ response: { status: 500, data: { message: 'x'.repeat(501) } } });
    const { wrapper } = await renderPage();
    try {
      expect(wrapper.get('thead').text()).toContain(messages.collateral.code);
      const alert = wrapper.get('tbody [role="alert"]');
      expect(alert.get('p').text()).toBeTruthy();
      expect(alert.text()).not.toMatch(/500|xxx/);
      expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    } finally {
      wrapper.unmount();
    }
  });
  it('opens one adaptive section and cancels without a write', async () => {
    const { wrapper, table } = await renderPage();
    try {
      const form = await openForm(wrapper);
      expect(form.findAll('form')).toHaveLength(1);
      expect(form.find('[data-section-id="collateral-group"]').exists()).toBe(true);
      expect(table.props()).toMatchObject({ createForm: { size: 'md', title: messages.collateral.createTitle } });
      expect(form.findAll('.ui-form-actions--center button')).toHaveLength(2);
      await form.get('.ui-form-actions button').trigger('click');
      await flushPromises();
      expect(table.getComponent({ name: 'VDialog' }).props('modelValue')).toBe(false);
      expect(http.post).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });
  it('sends the selected column and direction to the server and clears sorting on the third click', async () => {
    const { wrapper } = await renderPage();
    try {
      const params = { page: 0, size: 10 };
      expect(http.get.mock.calls[0][1].params).toEqual(params);
      for (const sort of ['collateralTypeCode,asc', 'collateralTypeCode,desc', undefined]) {
        const header = wrapper.findAll('thead th').find((cell) => cell.text().includes(messages.collateral.code));
        if (!header) throw new Error('Missing collateral code header');
        await header.trigger('click');
        await vi.waitFor(() => {
          expect(http.get).toHaveBeenLastCalledWith(
            collateralListUrl,
            expect.objectContaining({ params: sort ? { ...params, sort } : params })
          );
        });
      }
    } finally {
      wrapper.unmount();
    }
  });
  it('keeps all choices and reuses them across saving and validation changes', async () => {
    const rows = Array.from({ length: 16 }, (_, i) => ({
      collateralTypeId: i,
      collateralTypeName: 'Type ' + i,
      collateralTypeCode: String(i)
    }));
    const page = { totalElements: 16, totalPages: 2 };
    http.get
      .mockResolvedValueOnce({ data: { content: rows.slice(0, 10), page } })
      .mockResolvedValueOnce({ data: { content: rows.slice(10), page } })
      .mockResolvedValueOnce({ data: { content: rows.slice(0, 10), page } })
      .mockResolvedValueOnce({ data: { content: rows.slice(10), page } });
    const { wrapper } = await renderPage();
    expect(http.get.mock.calls[0][1].params).toEqual({ page: 0, size: 10 });
    expect(wrapper.findAll('tbody tr')).toHaveLength(10);
    wrapper.getComponent({ name: 'VPagination' }).vm.$emit('update:modelValue', 2);
    await flushPromises();
    await vi.waitFor(() => expect(http.get.mock.calls[1]?.[1].params).toEqual({ page: 1, size: 10 }));
    await flushPromises();
    expect(wrapper.findAll('tbody tr')).toHaveLength(6);
    expect(wrapper.get('tbody').text()).toContain('Type 15');
    const form = await openForm(wrapper);
    const choices = form.getComponent({ name: 'VSelect' }).props('items');
    expect(choices).toHaveLength(16);
    expect(choices).toContainEqual({ title: 'Type 0', value: 0 });
    let finish!: () => void;
    http.post.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve({ data: { isSuccess: false } });
      })
    );
    form.vm.$emit('submit', { collateralTypeId: 30, collateralGroupTypeId: 1 });
    await flushPromises();
    expect(form.props('loading')).toBe(true);
    expect(form.getComponent({ name: 'VSelect' }).props('items')).toBe(choices);
    finish();
    await flushPromises();
    expect(form.props('formError')).toBeTruthy();
    expect(form.getComponent({ name: 'VSelect' }).props('items')).toBe(choices);
    expect(http.get).toHaveBeenCalledTimes(4);
    wrapper.unmount();
  });
  it('ignores a late response and keeps the accepted options when the next response is invalid', async () => {
    const { wrapper, table } = await renderPage();
    try {
      expect(table.props('axiosInstance')).toBeUndefined();
      let finish!: (value: unknown) => void;
      const older = new Promise((resolve) => {
        finish = resolve;
      });
      const result = (title: string) => ({
        data: {
          content: [{ collateralTypeId: 0, collateralTypeCode: '001', collateralTypeName: title }],
          page: { totalElements: 1, totalPages: 1 }
        }
      });
      http.get.mockReturnValueOnce(older).mockResolvedValueOnce(result('Current'));
      const pending = table.vm.fetchData();
      await flushPromises();
      await table.vm.fetchData();
      finish(result('Late'));
      await pending;
      http.get.mockResolvedValueOnce({ data: { content: [], page: { totalPages: -1, totalElements: 0 } } });
      await table.vm.fetchData();
      await flushPromises();
      expect(table.props('formProps')?.types).toEqual([{ title: 'Current', value: 0 }]);
      expect(wrapper.find('.data-table-error').exists()).toBe(true);
      expect(http.post).not.toHaveBeenCalled();
    } finally {
      wrapper.unmount();
    }
  });
  it('uses the table toolbar and unwraps the list for both rows and form choices', async () => {
    const { wrapper, table } = await renderPage();
    expect(http.get).toHaveBeenCalledWith(collateralListUrl, expect.objectContaining({ params: { page: 0, size: 10 } }));
    expect(wrapper.get('tbody').text()).toContain('Sample');
    expect(table.props('formProps')?.types).toEqual([{ title: 'Sample', value: 1 }]);
    const buttons = wrapper.findAll('.action-buttons button');
    expect(buttons).toHaveLength(2);
    http.get.mockResolvedValueOnce({ data: { content: [], page: { totalElements: 0, totalPages: 0 } } });
    await buttons[1].trigger('click');
    await vi.waitFor(() => expect(table.props('formProps')?.types).toEqual([]));
    expect(http.get).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });
  it('retries only the failed read after a committed write', async () => {
    const { wrapper, table } = await renderPage();
    const form = await openForm(wrapper);
    http.post.mockResolvedValueOnce({ data: { isSuccess: true } });
    http.get.mockRejectedValueOnce(new Error('offline'));
    form.vm.$emit('submit', { collateralTypeId: 1, collateralGroupTypeId: 3 });
    await flushPromises();
    expect(wrapper.text()).toContain('تغییرات ثبت شد');
    expect(table.getComponent({ name: 'VDialog' }).props('modelValue')).toBe(false);
    const retry = '.data-table-error .ui-state__button';
    await wrapper.get(retry).trigger('click');
    await flushPromises();
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledTimes(3);
    expect(wrapper.find(retry).exists()).toBe(false);
    wrapper.unmount();
  });
  it('refreshes only after success and ignores duplicate submissions', async () => {
    const { wrapper } = await renderPage();
    const form = await openForm(wrapper);
    const payload = { collateralTypeId: 1, collateralGroupTypeId: 3 };
    http.post.mockResolvedValueOnce({ data: { isSuccess: false } }).mockResolvedValueOnce({ data: { isSuccess: true } });
    form.vm.$emit('submit', payload);
    await flushPromises();
    expect(form.props('formError')).toBeTruthy();
    expect(http.get).toHaveBeenCalledTimes(1);
    form.vm.$emit('submit', payload);
    form.vm.$emit('submit', payload);
    await flushPromises();
    expect(http.post).toHaveBeenCalledTimes(2);
    expect(http.post).toHaveBeenCalledWith(expect.stringContaining('/add-collateral-type-to-group-type-message'), {
      collateralTypeAlongWithGroupTypeList: [payload]
    });
    expect(http.get).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });
});

describe('collateral validation feedback', () => {
  it.each([400, 422])('keeps the editor open for mixed or unknown fields on %i', async (status) => {
    http.get.mockResolvedValue({ data: { content: [], page: { totalElements: 0, totalPages: 0 } } });
    const { wrapper } = await renderPage();
    const form = await openForm(wrapper);
    for (const errors of [{ groupReference: ['unknown'] }, { groupReference: ['unknown'], collateralTypeId: ['required'] }]) {
      http.post.mockRejectedValueOnce({ isAxiosError: true, response: { status, data: { message: 'summary', errors } } });
      form.vm.$emit('submit', { collateralTypeId: 1, collateralGroupTypeId: 3 });
      await flushPromises();
      expect(form.props('formError')).toBe('summary');
      expect(form.props('fieldErrors')).toEqual(errors.collateralTypeId ? { collateralTypeId: ['required'] } : {});
      expect(document.body.textContent).toContain('summary');
    }
    wrapper.unmount();
  });
});
