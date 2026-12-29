import { computed, ref, reactive, type Component, type Ref } from 'vue';
import { CustomDataTable as AtlasTable } from '@amirjalili1374/ui-kit';
import type { AxiosInstance } from 'axios';
import type { ServerFieldErrors } from './serverErrors';
import type { tableSubmit } from './tableSubmit';

type Table = InstanceType<typeof AtlasTable>;
const has = (key: string) => Object.hasOwn(AtlasTable.props ?? {}, key);
export const supportsTableForms = has('createForm');
// Registry 1.12 has one shared editor. Keep the compatibility check out of pages.
export function tableEditors(component: Component, title?: string, includeEdit = false) {
  if (!supportsTableForms) return { formComponent: component };
  const createForm = { component, title, size: 'md' as const };
  return { createForm, ...(includeEdit ? { editForm: { component, size: 'md' as const } } : {}) };
}
interface Options {
  submitHandler: ReturnType<typeof tableSubmit>;
  formProps: () => Record<string, unknown>;
  createClient?: (onRead?: (status: 'success' | 'error') => void) => AxiosInstance;
}

// Temporary bridge for the two create forms supported on the registry package.
// Only the legacy path owns submission. A local demo updates its items directly.
export function useCreateBindings(table: Ref<Table | null>, options: Options) {
  if (has('submitHandler')) {
    const client = options.createClient?.();
    return {
      retry: null,
      bindings: computed(() => ({
        submitHandler: options.submitHandler,
        ...(client ? { axiosInstance: client } : {}),
        formProps: options.formProps()
      }))
    };
  }

  const saving = ref(false);
  const refreshing = ref(false);
  const refreshFailed = ref(false);
  let pendingRefresh = false;
  const client = options.createClient?.((status) => {
    if (!pendingRefresh || !table.value) return;
    refreshFailed.value = status === 'error';
    if (status === 'success') pendingRefresh = false;
  });
  const errors = ref<{ formError: string; fieldErrors: ServerFieldErrors }>({ formError: '', fieldErrors: {} });
  function reset() {
    errors.value = { formError: '', fieldErrors: {} };
  }
  async function refresh() {
    if (!table.value || refreshing.value) return;
    refreshing.value = true;
    try {
      await table.value.fetchData();
    } catch {
      refreshFailed.value = true;
    } finally {
      refreshing.value = false;
    }
  }
  async function save(payload: unknown) {
    if (saving.value || refreshing.value || !table.value) return;
    const instance = table.value;
    saving.value = true;
    reset();
    try {
      const result = await options.submitHandler(payload);
      if (result === 'cancelled' || table.value !== instance) return;
      if (result !== true) {
        errors.value = result;
        return;
      }
      table.value.closeDialog();
      if (!client) return;
      pendingRefresh = true;
      saving.value = false;
      await refresh();
    } finally {
      saving.value = false;
    }
  }
  return {
    retry: reactive({ failed: refreshFailed, loading: refreshing, refresh }),
    bindings: computed(() => ({
      ...(client ? { axiosInstance: client } : {}),
      formProps: { ...options.formProps(), ...errors.value, loading: saving.value },
      formOwnsSubmit: true,
      formSubmitting: saving.value || refreshing.value,
      onFormOpen: reset,
      onFormSubmit: save
    }))
  };
}
