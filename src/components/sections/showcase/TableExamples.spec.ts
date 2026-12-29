import { mount, flushPromises } from '@vue/test-utils';
import vuetify from '@/plugins/vuetify';
import { createPinia } from 'pinia';
import { CustomDataTable } from '@amirjalili1374/ui-kit';
import { it, expect, vi } from 'vitest';
import TableExamples from './TableExamples.vue';
import ExampleEditor from './ExampleEditor.vue';
import { messages } from '@/messages';

it('switches the five reference patterns and saves a validated sample without network access', async () => {
  vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { width: 1024, height: 768, offsetLeft: 0, offsetTop: 0 }));
  const wrapper = mount(TableExamples, { global: { plugins: [vuetify, createPinia()] } });
  try {
    expect(wrapper.getComponent({ name: 'VSelect' }).props('transition')).toBe('fade-transition');
    const table = () => wrapper.getComponent(CustomDataTable);
    async function mode(value: string) {
      wrapper.getComponent({ name: 'VSelect' }).vm.$emit('update:modelValue', value);
      await flushPromises();
    }
    expect(table().props('actions')).toEqual(['create', 'edit']);
    expect(table().props('formComponent')).toBeUndefined();
    await mode('read');
    expect(table().props('actions')).toEqual([]);
    await mode('lookup');
    expect(table().props('selectable')).toBe(true);
    table().vm.$emit('selection-change', [{ title: 'Selected' }]);
    await flushPromises();
    expect(wrapper.text()).toContain('Selected');
    await mode('custom');
    expect(
      (table().props() as { createForm?: { component?: unknown } }).createForm?.component ?? table().props('formComponent')
    ).toBeTruthy();
    expect(table().props('actions')).toEqual(['create', 'edit']);
    await mode('managed');
    await wrapper.get('.action-buttons button').trigger('click');
    await flushPromises();
    const form = wrapper.getComponent(ExampleEditor);
    form.vm.$emit('submit', { title: '' });
    await flushPromises();
    expect(form.props('formError')).toBe(messages.showcase.sampleSaveFailed);
    form.vm.$emit('submit', { title: 'Saved' });
    await flushPromises();
    expect(wrapper.get('tbody').text()).toContain('Saved');
    expect(wrapper.findAll('tbody tr')).toHaveLength(3);
  } finally {
    wrapper.unmount();
    vi.unstubAllGlobals();
  }
});

it('consumes managed field errors, clears them on input and accepts fresh feedback', async () => {
  const warning = vi.fn();
  const wrapper = mount(ExampleEditor, {
    props: { modelValue: { title: 'draft' }, independent: true, fieldErrors: { title: ['Rejected'] }, formError: 'Summary' },
    global: { plugins: [vuetify, createPinia()], config: { warnHandler: warning } }
  });
  try {
    expect(wrapper.text()).toContain('Rejected');
    expect(wrapper.vm.$attrs).not.toHaveProperty('fieldErrors');
    await wrapper.get('input').setValue('fixed');
    await flushPromises();
    expect(wrapper.text()).not.toContain('Rejected');
    expect(wrapper.text()).toContain('Summary');
    await wrapper.setProps({ fieldErrors: { title: ['Retry'] } });
    expect(wrapper.text()).toContain('Retry');
    expect(warning).not.toHaveBeenCalled();
  } finally {
    wrapper.unmount();
  }
});
