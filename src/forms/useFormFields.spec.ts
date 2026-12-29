import { ref, nextTick } from 'vue';
import { expect, it } from 'vitest';
import { useFormFields } from '@amirjalili1374/ui-kit/form-tools';
import type { ServerFieldErrors } from './serverErrors';

it('replaces the model without dropping the key, mutating the parent or clearing sibling errors', async () => {
  const initial = { id: 0, name: 'a', code: '001' };
  const model = ref(initial);
  const incoming = ref<ServerFieldErrors>({ name: ['required'], code: ['invalid'] });
  const { field, errors } = useFormFields(model, () => incoming.value);
  const name = field('name');
  name.value = 'b';
  expect(model.value).toEqual({ id: 0, name: 'b', code: '001' });
  expect(initial.name).toBe('a');
  expect(errors.value).toEqual({ code: ['invalid'] });
  expect(incoming.value.name).toEqual(['required']);
  incoming.value = { name: ['duplicate'] };
  await nextTick();
  expect(errors.value).toEqual({ name: ['duplicate'] });
  model.value = { id: 2, name: 'next', code: '002' };
  expect(name.value).toBe('next');
});
it('works without server errors and preserves falsy values', () => {
  const model = ref({ enabled: true, count: 1 });
  const { field, errors } = useFormFields(model);
  field('enabled').value = false;
  field('count').value = 0;
  expect(model.value).toEqual({ enabled: false, count: 0 });
  expect(errors.value).toEqual({});
});
