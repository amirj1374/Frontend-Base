import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import { createVuetify } from 'vuetify';
import CollateralGroupForm from './CollateralGroupForm.vue';

describe('CollateralGroupForm', () => {
  it('validates and emits the normalized form data without using a service', async () => {
    const wrapper = mount(CollateralGroupForm, {
      props: {
        modelValue: { collateralTypeId: 1, collateralGroupTypeId: '' },
        types: [{ value: 1, title: 'Sample' }],
        loading: false,
        fieldErrors: {},
        formError: ''
      },
      global: { plugins: [createPinia(), createVuetify()] }
    });
    const form = wrapper.get('[data-test="app-form-submit"]');
    await form.trigger('click');
    await flushPromises();
    expect(wrapper.emitted('submit')).toBeUndefined();
    await wrapper.setProps({ modelValue: { collateralTypeId: 1, collateralGroupTypeId: '۱۲۳' } });
    await form.trigger('click');
    await flushPromises();
    expect(wrapper.emitted('submit')).toEqual([[{ collateralTypeId: 1, collateralGroupTypeId: 123 }]]);
    wrapper.unmount();
  });
});

it('emits an immutable update and clears only the edited input error', async () => {
  const modelValue = { collateralTypeId: 0, collateralGroupTypeId: '1' };
  const fieldErrors = { collateralTypeId: ['type error'], collateralGroupTypeId: ['group error'] };
  const wrapper = mount(CollateralGroupForm, {
    props: {
      modelValue,
      fieldErrors,
      types: [{ title: 'Type', value: 0 }],
      loading: false,
      formError: 'summary'
    },
    global: { plugins: [createPinia(), createVuetify()] }
  });
  expect(wrapper.text()).toContain('group error');
  await wrapper.get('input[inputmode=numeric]').setValue('۲۴');
  await flushPromises();
  expect(wrapper.emitted('update:modelValue')).toEqual([[{ collateralTypeId: 0, collateralGroupTypeId: '۲۴' }]]);
  expect(modelValue.collateralGroupTypeId).toBe('1');
  expect(fieldErrors.collateralGroupTypeId).toEqual(['group error']);
  expect(wrapper.text()).toContain('type error');
  expect(wrapper.text()).toContain('summary');
  expect(wrapper.text()).not.toContain('group error');
  await wrapper.setProps({ fieldErrors: { collateralGroupTypeId: ['again'] } });
  await flushPromises();
  expect(wrapper.text()).toContain('again');
  wrapper.unmount();
});
