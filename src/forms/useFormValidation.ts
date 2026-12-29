import { nextTick, readonly, ref, shallowRef } from 'vue';
import { normalizeAppError, type AppError } from '@/errors/appError';
import {
  resolveServerValidationErrors,
  extractServerValidationErrors,
  type ServerFieldErrors,
  type ServerValidationErrors
} from './serverErrors';

/** The validation methods used from Vuetify VForm or UI Kit AppForm. */
export interface ValidatableForm {
  validate(): Promise<boolean | { valid: boolean; errors: ReadonlyArray<{ id: string | number; errorMessages: string[] }> }>;
  reset?(): void;
  resetValidation(): void;
}

export interface UseFormValidationOptions {
  /** Only fields rendered by this form. Unknown server keys receive a form summary. */
  knownFields?: readonly string[];
  /** Maps a backend validation payload to field/form errors. Defaults to the shared adapter. */
  extractErrors?: (details: unknown) => ServerValidationErrors;
  /** Move keyboard focus to the first invalid field after a failed submit. Default `true`. */
  focusFirstInvalid?: boolean;
}

export type SubmitResult<T> =
  { ok: true; value: T } | { ok: false; reason: 'invalid' | 'busy' } | { ok: false; reason: 'server-validation'; error: AppError };

/**
 * Submit flow for a UI Kit `<AppForm>` or Vuetify `<v-form>`.
 *
 *   const { formRef, submit, isSubmitting, errorsFor, clearServerError, formErrors } = useFormValidation();
 *   const onSubmit = () => submit(() => api.thing.save(model));
 *
 *   <v-form ref="formRef" @submit.prevent="onSubmit">
 *     <v-text-field v-model="model.name" :rules="[rules.required()]"
 *                   :error-messages="errorsFor('name')" @update:model-value="clearServerError('name')" />
 *     <v-btn type="submit" :loading="isSubmitting">…</v-btn>
 *   </v-form>
 *
 * Behaviour:
 * - Client rules run first; on failure every invalid field shows its error and
 *   focus moves to the first one. The handler is not called.
 * - Double submits are ignored while a submission is in progress.
 * - A backend 400/422 is mapped to field errors (shown in the same place as
 *   client errors) and form-level messages (`formErrors`).
 * - Any other error is re-thrown unchanged so the caller's error handling applies.
 */
export function useFormValidation(options: UseFormValidationOptions = {}) {
  const extractErrors = options.extractErrors ?? extractServerValidationErrors;
  const focusFirstInvalid = options.focusFirstInvalid ?? true;

  const formRef = shallowRef<ValidatableForm | null>(null);
  const isSubmitting = ref(false);
  const serverErrors = ref<ServerFieldErrors>({});
  const formErrors = ref<string[]>([]);

  /** Backend errors for one field; bind to `:error-messages`. */
  const errorsFor = (field: string): string[] => serverErrors.value[field] ?? [];

  /** Drops a field's backend error once the user edits it. */
  function clearServerError(field: string): void {
    if (!(field in serverErrors.value)) return;
    const rest = { ...serverErrors.value };
    delete rest[field];
    serverErrors.value = rest;
  }

  function clearServerErrors(): void {
    serverErrors.value = {};
    formErrors.value = [];
  }

  async function focusField(id: string | number | undefined): Promise<void> {
    if (!focusFirstInvalid || id === undefined) return;
    await nextTick();
    document.getElementById(String(id))?.focus();
  }

  async function submit<T>(handler: () => T | Promise<T>): Promise<SubmitResult<T>> {
    if (isSubmitting.value) return { ok: false, reason: 'busy' };
    const form = formRef.value;
    if (!form) throw new Error('useFormValidation: bind `formRef` to an <AppForm> or <v-form>.');

    isSubmitting.value = true;
    try {
      clearServerErrors();
      const result = await form.validate();
      const valid = typeof result === 'boolean' ? result : result.valid;
      if (!valid) {
        if (typeof result !== 'boolean') await focusField(result.errors[0]?.id);
        return { ok: false, reason: 'invalid' };
      }

      try {
        return { ok: true, value: await handler() };
      } catch (error) {
        const appError = normalizeAppError(error);
        if (appError.kind !== 'validation') throw error;
        const extracted = resolveServerValidationErrors(appError.details, options.knownFields, extractErrors);
        serverErrors.value = extracted.fields;
        formErrors.value = extracted.form;
        return { ok: false, reason: 'server-validation', error: appError };
      }
    } finally {
      isSubmitting.value = false;
    }
  }

  /** Resets a native form; adaptive forms reset validation while the consumer owns values. */
  function reset(): void {
    const form = formRef.value;
    if (form?.reset) form.reset();
    else form?.resetValidation();
    clearServerErrors();
  }

  /** Clears validation state and backend errors but keeps values. */
  function resetValidation(): void {
    formRef.value?.resetValidation();
    clearServerErrors();
  }

  return {
    formRef,
    isSubmitting: readonly(isSubmitting),
    serverErrors: readonly(serverErrors),
    formErrors: readonly(formErrors),
    errorsFor,
    clearServerError,
    submit,
    reset,
    resetValidation
  };
}
