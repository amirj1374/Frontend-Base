import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, reactive } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { createVuetify } from 'vuetify';
import { VForm, VTextField } from 'vuetify/components';
import vuetifyPlugin from '@/plugins/vuetify';
import { rules } from './rules';
import { validationMessages } from './messages';
import { useFormValidation } from './useFormValidation';

const vuetify = createVuetify({ defaults: { VForm: { validateOn: 'submit lazy' } } });

/** A minimal form written the way the standard prescribes (explicit fields, no loops). */
function mountForm() {
  let api!: ReturnType<typeof useFormValidation> & { model: { name: string; code: string } };
  const Form = defineComponent({
    setup() {
      const model = reactive({ name: '', code: '' });
      const form = useFormValidation();
      api = Object.assign(form, { model });
      return () =>
        h(VForm, { ref: form.formRef, onSubmit: (event: Event) => event.preventDefault() }, () => [
          h(VTextField, {
            id: 'field-name',
            label: 'نام',
            modelValue: model.name,
            rules: [rules.required(), rules.maxLength(5)],
            errorMessages: form.errorsFor('name'),
            'onUpdate:modelValue': (value: string) => {
              model.name = value;
              form.clearServerError('name');
            }
          }),
          h(VTextField, {
            id: 'field-code',
            label: 'کد',
            modelValue: model.code,
            rules: [rules.required(), rules.digits()],
            errorMessages: form.errorsFor('code'),
            'onUpdate:modelValue': (value: string) => {
              model.code = value;
              form.clearServerError('code');
            }
          })
        ]);
    }
  });
  const wrapper = mount(Form, { attachTo: document.body, global: { plugins: [vuetify] } });
  return { wrapper, api: () => api };
}

const validationError = (data: unknown) => {
  const config = { headers: {} } as InternalAxiosRequestConfig;
  return new AxiosError('invalid', 'ERR_BAD_REQUEST', config, undefined, {
    config,
    status: 422,
    statusText: 'Unprocessable Entity',
    headers: {},
    data
  });
};

const inputOf = (wrapper: VueWrapper, id: string) => wrapper.find(`#${id}`);
const fieldOf = (wrapper: VueWrapper, id: string) => inputOf(wrapper, id).element.closest('.v-input')!;

describe('useFormValidation', () => {
  let current: VueWrapper | null = null;
  afterEach(() => {
    current?.unmount();
    current = null;
  });

  it('blocks submit, marks every invalid field and focuses the first one', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    const handler = vi.fn();

    const result = await api().submit(handler);
    await nextTick();

    expect(result).toEqual({ ok: false, reason: 'invalid' });
    expect(handler).not.toHaveBeenCalled();
    expect(fieldOf(wrapper, 'field-name').classList).toContain('v-input--error');
    expect(fieldOf(wrapper, 'field-code').classList).toContain('v-input--error');
    expect(wrapper.text()).toContain(validationMessages.required);
    expect(inputOf(wrapper, 'field-name').attributes('aria-describedby')).toBeTruthy();
    expect(document.activeElement?.id).toBe('field-name');
  });

  it('runs the handler once the form is valid', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    api().model.name = 'Ali';
    api().model.code = '۱۲۳';
    await nextTick();

    const result = await api().submit(async () => 'saved');

    expect(result).toEqual({ ok: true, value: 'saved' });
    expect(fieldOf(wrapper, 'field-name').classList).not.toContain('v-input--error');
  });

  it('shows backend field errors on the matching fields and clears them on edit', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    api().model.name = 'Ali';
    api().model.code = '123';
    await nextTick();

    const result = await api().submit(async () => {
      throw validationError({ fieldErrors: [{ field: 'code', message: 'کد تکراری است.' }] });
    });
    await nextTick();

    expect(result).toMatchObject({ ok: false, reason: 'server-validation' });
    expect(fieldOf(wrapper, 'field-code').classList).toContain('v-input--error');
    expect(wrapper.text()).toContain('کد تکراری است.');
    expect(api().formErrors.value).toEqual([]);

    await inputOf(wrapper, 'field-code').setValue('124');
    await nextTick();
    expect(wrapper.text()).not.toContain('کد تکراری است.');
  });

  it('surfaces a generic Persian form message when the backend names no field', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    api().model.name = 'Ali';
    api().model.code = '1';
    await nextTick();

    await api().submit(async () => {
      throw validationError({});
    });
    expect(api().formErrors.value).toEqual([validationMessages.serverRejected]);
  });

  it('re-throws non-validation errors unchanged', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    api().model.name = 'Ali';
    api().model.code = '1';
    await nextTick();
    const failure = new Error('network down');
    await expect(
      api().submit(async () => {
        throw failure;
      })
    ).rejects.toBe(failure);
    expect(api().isSubmitting.value).toBe(false);
  });

  it('ignores a second submit while the first is running', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    api().model.name = 'Ali';
    api().model.code = '1';
    await nextTick();
    let release!: () => void;
    const first = api().submit(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    await expect(api().submit(vi.fn())).resolves.toEqual({ ok: false, reason: 'busy' });
    release();
    await expect(first).resolves.toMatchObject({ ok: true });
  });

  it('validates only on submit, including after an invalid submit', async () => {
    const { wrapper, api } = mountForm();
    current = wrapper;
    await inputOf(wrapper, 'field-name').trigger('focus');
    await inputOf(wrapper, 'field-name').setValue('toolong');
    await nextTick();
    expect(fieldOf(wrapper, 'field-name').classList).not.toContain('v-input--error');

    await inputOf(wrapper, 'field-name').trigger('blur');
    expect(fieldOf(wrapper, 'field-name').classList).not.toContain('v-input--error');

    await api().submit(vi.fn());
    expect(fieldOf(wrapper, 'field-name').classList).toContain('v-input--error');

    await inputOf(wrapper, 'field-name').setValue('ok');
    expect(fieldOf(wrapper, 'field-name').classList).toContain('v-input--error');
    await api().submit(vi.fn());
    expect(fieldOf(wrapper, 'field-name').classList).not.toContain('v-input--error');
  });

  it('the application Vuetify instance applies the same validation timing to every form', () => {
    expect(vuetifyPlugin.defaults.value?.VForm).toMatchObject({ validateOn: 'submit lazy' });
  });

  it('fails loudly when formRef is not bound', async () => {
    await expect(useFormValidation().submit(vi.fn())).rejects.toThrow('bind `formRef`');
  });

  it('accepts Adaptive Form validation and keeps server errors mapped to fields', async () => {
    const form = useFormValidation();
    const validate = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const resetValidation = vi.fn();
    form.formRef.value = { validate, resetValidation };
    const handler = vi.fn(async () => {
      throw validationError({ errors: { collateralGroupTypeId: ['شناسه نامعتبر است.'] } });
    });

    expect(await form.submit(handler)).toEqual({ ok: false, reason: 'invalid' });
    expect(handler).not.toHaveBeenCalled();
    expect(await form.submit(handler)).toMatchObject({ ok: false, reason: 'server-validation' });
    expect(form.errorsFor('collateralGroupTypeId')).toEqual(['شناسه نامعتبر است.']);
    form.reset();
    expect(resetValidation).toHaveBeenCalledOnce();
  });
});

describe('submit lifecycle', () => {
  it('locks before validating, rejects overlapping calls and unlocks after completion', async () => {
    const form = useFormValidation();
    const validate = vi.fn(async () => true);
    form.formRef.value = { validate, resetValidation: vi.fn() };
    const handler = vi.fn(() => 123);
    const first = form.submit(handler);
    expect(form.isSubmitting.value).toBe(true);
    await expect(form.submit(handler)).resolves.toEqual({ ok: false, reason: 'busy' });
    await expect(first).resolves.toEqual({ ok: true, value: 123 });
    expect(validate).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledOnce();
    expect(form.isSubmitting.value).toBe(false);
  });

  it('releases after validator and handler exceptions without masking either', async () => {
    const form = useFormValidation();
    const error = new Error('test');
    form.formRef.value = { validate: vi.fn().mockRejectedValueOnce(error).mockResolvedValue(true), resetValidation: vi.fn() };
    const handler = vi.fn().mockRejectedValueOnce(error).mockResolvedValue('done');
    for (let i = 0; i < 2; i++) {
      await expect(form.submit(handler)).rejects.toBe(error);
      expect(form.isSubmitting.value).toBe(false);
    }
    await expect(form.submit(handler)).resolves.toEqual({ ok: true, value: 'done' });
  });

  it('keeps mapped fields and a visible summary together', async () => {
    const form = useFormValidation({ knownFields: ['name'] });
    form.formRef.value = { validate: async () => true, resetValidation: vi.fn() };
    await form.submit(() => {
      throw validationError({ message: 'summary', errors: { name: 'required', 'items[0].code': 'invalid' } });
    });
    expect(form.serverErrors.value).toEqual({ name: ['required'] });
    expect(form.formErrors.value).toEqual(['summary']);
    expect(form.isSubmitting.value).toBe(false);
  });
});
