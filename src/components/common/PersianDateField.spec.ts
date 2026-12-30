import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { createVuetify } from 'vuetify';
import { VTextField } from 'vuetify/components';
import Vue3PersianDatetimePicker from 'vue3-persian-datetime-picker';
import { formatPersianDate } from '@/forms/persianDate';
import PersianDateField from './PersianDateField.vue';

it('keeps the Core day across Nowruz and ignores invalid dates', () => {
  expect(formatPersianDate('2025-03-20 00:00:00.0')).toBe('۱۴۰۳/۱۲/۳۰');
  expect(formatPersianDate('2025-03-21T00:00:00+03:30')).toBe('۱۴۰۴/۰۱/۰۱');
  expect(formatPersianDate('2025-02-29')).toBe('');
  expect(formatPersianDate(null)).toBe('');
});

it('displays Persian dates while validating and emitting Gregorian days', async () => {
  const field = mount(PersianDateField, {
    props: { modelValue: '2011-12-03' },
    global: { plugins: [createVuetify()], components: { Vue3PersianDatetimePicker, VTextField } }
  });
  const text = field.getComponent(VTextField);
  expect(text.get('input').element.value).toBe('۱۳۹۰/۰۹/۱۲');
  expect(text.props('validationValue')).toBe('2011-12-03');
  await text.get('input').trigger('keydown.enter');
  await field.get('.vpd-actions button').trigger('click');
  expect(field.emitted('update:modelValue')).toEqual([['2011-12-03']]);
  await field.setProps({ modelValue: '2022-03-20' });
  expect(text.get('input').element.value).toBe('۱۴۰۰/۱۲/۲۹');
  text.vm.$emit('click:clear', new MouseEvent('click'));
  expect(field.emitted('update:modelValue')?.at(-1)).toEqual(['']);
  field.unmount();
});
