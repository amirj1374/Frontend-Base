import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import { createVuetify } from 'vuetify';
import CollateralGroupForm from './CollateralGroupForm.vue';

describe('CollateralGroupForm', () => {
  it('validates and emits the normalized form data without using a service', async () => {
    const wrapper = mount(CollateralGroupForm, {
      props: {
        modelValue: { collateralTypeId: 1, collateralGroupTypeId: '' },
        rows: [{ collateralTypeId: 1, collateralTypeName: 'نمونه', collateralTypeCode: '1' }],
        loading: false,
        fieldErrors: {},
        formError: ''
      },
      global: { plugins: [createPinia(), createVuetify()] }
    });
    const form = wrapper.findComponent({ name: 'AppForm' });
    form.vm.$emit('submit');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(wrapper.emitted('submit')).toBeUndefined();
    await wrapper.setProps({ modelValue: { collateralTypeId: 1, collateralGroupTypeId: '۱۲۳' } });
    form.vm.$emit('submit');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(wrapper.emitted('submit')).toEqual([[{ collateralTypeId: 1, collateralGroupTypeId: 123 }]]);
    wrapper.unmount();
  });
});
