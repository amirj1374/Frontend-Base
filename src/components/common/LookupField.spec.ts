import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createVuetify } from 'vuetify';
import { installTableClient } from '@/app/tableClient';
import { createPinia } from 'pinia';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import { messages } from '@/messages';
import LookupField from './LookupField.vue';

const http = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));
enableAutoUnmount(afterEach);
beforeEach(() => {
  http.get.mockReset();
});
const confirmed = { id: 1, title: 'First' };
const page = (id: number, title: string) => ({ data: { content: [{ id, title }], page: { totalElements: 20, totalPages: 2 } } });
async function openLookup() {
  const wrapper = mount(LookupField, {
    props: { apiUrl: '/first', header: [{ key: 'title', title: 'Title' }], modelValue: confirmed },
    global: {
      plugins: [createPinia(), createVuetify(), installTableClient],
      stubs: { VNavigationDrawer: { template: '<div><slot /></div>' } }
    }
  });
  wrapper.vm.openDrawer();
  await flushPromises();
  const table = () => wrapper.getComponent(AtlasTable);
  const button = (label: string) => wrapper.findAll('button').find((b) => b.text().trim() === label)!;
  const search = async (label = messages.common.search) => {
    const calls = http.get.mock.calls.length;
    await button(label).trigger('click');
    await vi.waitFor(() => expect(http.get).toHaveBeenCalledTimes(calls + 1));
    await flushPromises();
  };
  const select = async () => {
    await table().get('tbody input').setValue(true);
    await flushPromises();
  };
  return { wrapper, table, button, search, select };
}

it('discards the pending selection when switching lookups and accepts a real zero key', async () => {
  const { wrapper, button, search, select } = await openLookup();
  expect(http.get).not.toHaveBeenCalled();
  http.get.mockResolvedValueOnce(page(2, 'Draft')).mockResolvedValueOnce(page(0, 'Zero'));
  await search();
  await select();
  expect(button(messages.common.select).attributes('disabled')).toBeUndefined();
  await wrapper.setProps({ apiUrl: '/second' });
  await flushPromises();
  expect(button(messages.common.select).attributes('disabled')).toBeDefined();
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  expect(wrapper.props('modelValue')).toEqual(confirmed);
  await search();
  expect(http.get.mock.lastCall?.[0]).toBe('/second');
  await select();
  await button(messages.common.select).trigger('click');
  const zero = { id: 0, title: 'Zero' };
  expect(wrapper.emitted('update:modelValue')).toEqual([[zero]]);
  expect(wrapper.emitted('change')).toEqual([[zero]]);
});

it('does not confirm a stale row after paging, starts a new query at zero and fully clears criteria', async () => {
  const { wrapper, table, button, search, select } = await openLookup();
  http.get.mockResolvedValueOnce(page(1, 'One')).mockResolvedValue(page(2, 'Two'));
  const field = table().get('input[type="text"]');
  await field.setValue('One');
  await search();
  expect(http.get.mock.lastCall?.[1].params).toEqual({ 'title.equals': 'One', page: 0, size: 10 });
  await select();
  const stale = table().vm.getItems()[0];
  table().getComponent({ name: 'VPagination' }).vm.$emit('update:modelValue', 2);
  await vi.waitFor(() => expect(table().text()).toContain('Two'));
  table().vm.$emit('selection-change', [stale]);
  await flushPromises();
  expect(button(messages.common.select).attributes('disabled')).toBeDefined();
  await button(messages.common.select).trigger('click');
  expect(wrapper.emitted('change')).toBeUndefined();
  await select();
  await field.setValue('New');
  await search();
  expect(http.get.mock.lastCall?.[1].params).toEqual({ 'title.equals': 'New', page: 0, size: 10 });
  expect(button(messages.common.select).attributes('disabled')).toBeDefined();
  await select();
  await search(messages.common.clear);
  expect(http.get.mock.lastCall?.[1].params).toEqual({ page: 0, size: 10 });
  expect(button(messages.common.select).attributes('disabled')).toBeDefined();
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  expect(http.get).toHaveBeenCalledTimes(4);
});

it('does not commit a cancelled selection and emits null on clear', async () => {
  const wrapper = mount(LookupField, {
    props: { apiUrl: '/items', header: [{ key: 'title', title: 'Title' }], modelValue: { id: 0, title: 'Saved' } },
    global: {
      plugins: [createPinia(), createVuetify(), installTableClient],
      stubs: { VNavigationDrawer: { template: '<div><slot /></div>' } }
    }
  });
  try {
    wrapper.vm.openDrawer();
    await flushPromises();
    wrapper.getComponent(AtlasTable).vm.$emit('selection-change', [{ id: 1, title: 'Draft' }]);
    wrapper.vm.closeDrawer();
    await flushPromises();
    expect(wrapper.emitted('change')).toBeUndefined();
    expect(wrapper.get('input').element.value).toBe('Saved');
    wrapper.getComponent({ name: 'VTextField' }).vm.$emit('click:clear');
    expect(wrapper.emitted('change')).toEqual([[null]]);
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
  } finally {
    wrapper.unmount();
  }
});
