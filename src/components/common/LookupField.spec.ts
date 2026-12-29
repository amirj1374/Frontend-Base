import { mount, flushPromises } from '@vue/test-utils';
import { it, expect, vi } from 'vitest';
import { createVuetify } from 'vuetify';
import { installTableClient } from '@/app/tableClient';
import { createPinia } from 'pinia';
import { CustomDataTable } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import LookupField from './LookupField.vue';

const http = vi.hoisted(() => ({ get: vi.fn().mockResolvedValue({ data: { content: [] } }) }));
vi.mock('@/services/axiosInstance', () => ({ default: http }));

it('discards only the pending selection and searches the new resource after switching lookups', async () => {
  const confirmed = { id: 1, title: 'First' };
  const wrapper = mount(LookupField, {
    props: { apiUrl: '/first', header: [{ key: 'title', title: 'Title' }], modelValue: confirmed },
    global: {
      plugins: [createPinia(), createVuetify(), installTableClient],
      stubs: { VNavigationDrawer: { template: '<div><slot /></div>' } }
    }
  });
  wrapper.vm.openDrawer();
  await flushPromises();
  const table = wrapper.getComponent(CustomDataTable);
  const button = (label: string) => wrapper.findAll('button').find((b) => b.text().trim() === label)!;
  table.vm.$emit('selection-change', [{ id: 2, title: 'Draft' }]);
  await flushPromises();
  expect(button(messages.common.select).attributes('disabled')).toBeUndefined();
  await wrapper.setProps({ apiUrl: '/second' });
  await flushPromises();
  expect(button(messages.common.select).attributes('disabled')).toBeDefined();
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  expect(wrapper.props('modelValue')).toEqual(confirmed);
  expect(http.get).not.toHaveBeenCalled();
  await button(messages.common.search).trigger('click');
  await flushPromises();
  expect(http.get).toHaveBeenCalledTimes(1);
  expect(http.get.mock.calls[0][0]).toBe('/second');
  const zero = { id: 0, title: 'Zero' };
  wrapper.getComponent(CustomDataTable).vm.$emit('selection-change', [zero]);
  await flushPromises();
  await button(messages.common.select).trigger('click');
  expect(wrapper.emitted('update:modelValue')).toEqual([[zero]]);
  expect(wrapper.emitted('change')).toEqual([[zero]]);
  wrapper.unmount();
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
    wrapper.getComponent(CustomDataTable).vm.$emit('selection-change', [{ id: 1, title: 'Draft' }]);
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
