import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import { it, expect } from 'vitest';
import { nextTick } from 'vue';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import FormNotice from './FormNotice.vue';

it('updates an open notice with the surface style and keeps the error action', async () => {
  const pinia = createPinia();
  const wrapper = mount(FormNotice, { props: { type: 'error', retryable: true }, global: { plugins: [pinia, createVuetify()] } });
  const customizer = useCustomizerStore(pinia);
  for (const [style, variant, radius, elevation] of [
    ['premium-executive', 'flat', 'lg', 1],
    ['minimal', 'flat', 'lg', 0],
    ['precision', 'flat', 'sm', 0],
    ['monochrome', 'flat', 'sm', 0],
    ['glass', 'tonal', 'lg', 1],
    ['rounded', 'tonal', 'xl', 1],
    ['tonal', 'tonal', 'lg', 0],
    ['elevated', 'elevated', 'lg', 3]
  ] as const) {
    // Isolate presentation from the installed kit's supported preset list.
    Object.assign(customizer, { surfaceStyle: style });
    await nextTick();
    expect(wrapper.getComponent({ name: 'VAlert' }).props()).toMatchObject({ variant, rounded: radius, elevation, borderColor: 'error' });
  }
  await wrapper.get('button').trigger('click');
  expect(wrapper.emitted('retry')).toHaveLength(1);
  wrapper.unmount();
});
