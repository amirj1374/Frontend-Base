import { readResponseMessage } from '@/errors/responseMessage';
import { validationMessages } from './messages';

/**
 * Mapping of backend validation responses (HTTP 400/422) to form errors.
 *
 * ============================================================================
 * INTEGRATION POINT — backend validation error contract
 * ============================================================================
 * The backend's validation-error payload has not been formally specified.
 * `extractServerValidationErrors` recognizes the common shapes below; when the
 * contract is defined, adjust this single function (or pass a custom
 * `extractErrors` to `useFormValidation`). Forms do not need to change.
 *
 *   { fieldErrors: [{ field, message }] }           e.g. Spring / JHipster problem details
 *   { errors: [{ field | path | name, message }] }
 *   { violations: [{ field | propertyPath, message }] }
 *   { errors: { <field>: string | string[] } }
 *   { message | detail | title }                    form-level message
 * ============================================================================
 */

export type ServerFieldErrors = Record<string, string[]>;

export interface ServerValidationErrors {
  /** Messages keyed by field name; bind with `:error-messages`. */
  fields: ServerFieldErrors;
  /** Messages that do not belong to a single field. */
  form: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const asMessages = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value])
    .map((message) => readResponseMessage({ message }))
    .filter((message): message is string => !!message);

function addFieldMessage(target: ServerFieldErrors, field: unknown, messageValue: unknown): void {
  if (typeof field !== 'string' || field === '') return;
  const messages = asMessages(messageValue);
  if (messages.length) target[field] = [...(target[field] ?? []), ...messages];
}

function collectFromList(target: ServerFieldErrors, list: unknown): void {
  if (!Array.isArray(list)) return;
  for (const entry of list) {
    if (!isRecord(entry)) continue;
    addFieldMessage(target, entry.field ?? entry.path ?? entry.name ?? entry.propertyPath, entry.message ?? entry.defaultMessage);
  }
}

export function extractServerValidationErrors(details: unknown): ServerValidationErrors {
  const fields: ServerFieldErrors = Object.create(null);
  const form: string[] = [];
  if (!isRecord(details)) return { fields, form };

  collectFromList(fields, details.fieldErrors);
  collectFromList(fields, details.violations);
  if (Array.isArray(details.errors)) collectFromList(fields, details.errors);
  else if (isRecord(details.errors)) {
    for (const [field, messages] of Object.entries(details.errors)) addFieldMessage(fields, field, messages);
  }

  const formMessage = details.message ?? details.detail ?? details.title;
  if (Object.keys(fields).length === 0) form.push(...asMessages(formMessage));

  return { fields, form };
}

/** Route only renderable keys to inputs. Never surface technical field paths as messages. */
export function resolveServerValidationErrors(
  details: unknown,
  knownFields?: readonly string[],
  extract = extractServerValidationErrors
): ServerValidationErrors {
  const { fields, form } = extract(details);
  const visible = Object.entries(fields).filter(([key]) => !knownFields || knownFields.includes(key));
  const needsSummary = !visible.length || visible.length !== Object.keys(fields).length;
  return {
    fields: Object.fromEntries(visible),
    form: needsSummary && !form.length ? [readResponseMessage(details) ?? validationMessages.serverRejected] : form
  };
}
