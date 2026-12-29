import { mount, flushPromises } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import vuetify from '@/plugins/vuetify';
import { messages } from '@/messages';
import { supportsTableForms } from '@/forms/tableCompatibility';
import AtlasExample from './AtlasExample.vue';

const text = messages.showcase;
const operations = ['create', 'filter', 'edit', 'view'];
const mountSample = () => mount(AtlasExample, { global: { plugins: [vuetify, createPinia()] } });
describe.skipIf(!supportsTableForms)('AtlasTable adaptive sample', () => {
  let wrapper: ReturnType<typeof mountSample>;
  beforeEach(async () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { width: 1280, height: 800, offsetLeft: 0, offsetTop: 0 }));
    wrapper = mountSample();
    await flushPromises();
  });
  afterEach(() => {
    wrapper.unmount();
    vi.unstubAllGlobals();
  });
  // Vuetify retains closed dialogs during the leave animation.
  const activeDialog = () => wrapper.findAllComponents({ name: 'VDialog' }).find((d) => d.props('modelValue'))!;
  async function open(index: number) {
    const buttons = wrapper.findAll('.action-buttons button, tbody tr:first-child button');
    await buttons[index].trigger('click');
    await flushPromises();
    return activeDialog().getComponent({ name: 'AppForm' });
  }
  it.each(['continuous', 'accordion', 'tabs', 'stepper'])('opens all four independent forms in %s', async (mode) => {
    await wrapper.get('[data-layout="' + mode + '"]').trigger('click');
    for (const [index, op] of operations.entries()) {
      const form = await open(index);
      expect(form.attributes('data-operation')).toBe(op);
      expect(form.attributes('data-presentation')).toBe(mode);
      expect(form.findAll('form')).toHaveLength(2);
      expect(form.find('.app-form__footer .ui-form-actions--center').exists()).toBe(true);
      expect(form.find('[data-test="dialog-submit"]').exists()).toBe(op !== 'view' && mode !== 'stepper');

      const close = activeDialog();
      await close.getComponent({ name: 'VCardTitle' }).get('button').trigger('click');
      await flushPromises();
    }
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
  });
  it('validates, saves Persian digits, edits, filters and resets without remote data', async () => {
    const submit = async () => {
      await activeDialog().getComponent({ name: 'AppForm' }).get('[data-test="dialog-submit"]').trigger('click');
      await flushPromises();
    };
    const create = await open(0);
    await submit();
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    await create.findAll('input')[0].setValue('Atlas');
    await create.findAll('input')[2].setValue('۱۲۳');
    create.getComponent({ name: 'VSelect' }).vm.$emit('update:modelValue', text.active);
    await flushPromises();
    await submit();
    expect(wrapper.findAll('tbody tr')).toHaveLength(3);
    expect(wrapper.get('tbody').text()).toContain('123');
    const edit = await open(2);
    await edit.get('input').setValue('Updated');
    await submit();
    expect(wrapper.get('tbody').text()).toContain('Updated');
    const filter = await open(1);
    await filter.get('input').setValue('Atlas');
    await submit();
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    expect(wrapper.get('tbody').text()).toContain('Atlas');
    const cancel = await open(1);
    await cancel.get('input').setValue('Updated');
    await cancel.findAll('.ui-form-actions button')[1].trigger('click');
    await flushPromises();
    expect(wrapper.get('tbody').text()).toContain('Atlas');
    const reset = await open(1);
    expect(reset.get('input').element.value).toBe('Atlas');
    await reset.get('.ui-form-actions button').trigger('click');
    await vi.waitFor(() => expect(wrapper.findAll('tbody tr')).toHaveLength(3));
  });
});
