import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { expect, it } from 'vitest';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import vuetify from '@/plugins/vuetify';
import AdaptiveFormShowcase from './AdaptiveFormShowcase.vue';

it.each(['stepper', 'tabs'] as const)('resets values and returns to the first section only in stepper mode (%s)', async (mode) => {
  const pinia = createPinia();
  const customizer = useCustomizerStore(pinia);
  customizer.SET_FORM_PRESENTATION('tabs');
  const wrapper = mount(AdaptiveFormShowcase, { global: { plugins: [vuetify, pinia] } });
  try {
    await flushPromises();
    // Changing presentation preserves the current section, including a partially filled contact section.
    await wrapper.findAll('[role="tab"]')[1].trigger('click');
    await flushPromises();
    await wrapper.get('#field-mobile').setValue('09');
    customizer.SET_FORM_PRESENTATION(mode);
    await flushPromises();
    if (mode === 'stepper') {
      expect(wrapper.findAll('.app-form__step')[1].classes()).toContain('app-form__step--active');
      await wrapper.get('[data-test="app-form-next"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('.v-input--error').exists()).toBe(true);
    }
    await wrapper.get('[data-test="form-reset"]').trigger('click');
    await flushPromises();
    expect(wrapper.get<HTMLInputElement>('#field-mobile').element.value).toBe('');
    expect(wrapper.find('.v-input--error').exists()).toBe(false);
    if (mode === 'stepper') {
      expect(wrapper.findAll('.app-form__step')[0].classes()).toContain('app-form__step--active');
      expect(wrapper.get('[data-test="app-form-previous"]').attributes('disabled')).toBeDefined();
    } else {
      expect(wrapper.findAll('[role="tab"]')[1].attributes('aria-selected')).toBe('true');
    }
  } finally {
    wrapper.unmount();
  }
});
