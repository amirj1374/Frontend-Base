import { normalizeAppError } from '@/errors/appError';
import { resolveServerValidationErrors, type ServerFieldErrors } from './serverErrors';

type Action = { action: 'create' | 'edit'; key?: number | string };
type TableResult = true | 'cancelled' | { formError: string; fieldErrors: ServerFieldErrors };

/** AppForm has already validated the fields. The table owns the lock and the follow-up read. */
export function tableSubmit(write: (payload: unknown, context: Action) => Promise<boolean>, fields: readonly string[], failure: string) {
  return async (payload: unknown, context: Action = { action: 'create' }): Promise<TableResult> => {
    try {
      return (await write(payload, context)) === true ? true : { formError: failure, fieldErrors: {} };
    } catch (error) {
      const normalized = normalizeAppError(error);
      if (normalized.kind === 'cancelled') return 'cancelled';
      if (normalized.kind === 'validation') {
        const validation = resolveServerValidationErrors(normalized.details, fields);
        return { fieldErrors: validation.fields, formError: validation.form[0] ?? '' };
      }
      return { fieldErrors: {}, formError: normalized.message || failure };
    }
  };
}
