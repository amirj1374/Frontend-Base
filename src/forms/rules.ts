import { NationalCodeValidator } from '@amirjalili1374/ui-kit/utils';
import { normalizeDigits, isEmptyValue } from '@amirjalili1374/ui-kit/form-tools';
import { formatValidationMessage, type ValidationMessageKey } from './messages';
export { normalizeDigits, isEmptyValue };

/**
 * Field validation rules in Vuetify's native format.
 *
 * A rule returns `true` when the value is valid, otherwise the error message to
 * show. Pass rules to any Vuetify input (or a UI Kit input that wraps one):
 *
 *   <v-text-field v-model="model.name" :rules="[rules.required(), rules.maxLength(100)]" />
 *
 * Conventions:
 * - Every rule except `required` accepts empty values, so rules compose:
 *   optional fields simply omit `required()`.
 * - Messages are Persian and come from one place (./messages.ts).
 * - Persian/Arabic-Indic digits (۰-۹, ٠-٩) are accepted wherever digits are
 *   expected.
 */
export type RuleResult = true | string;
export type FieldRule<T = unknown> = (value: T) => RuleResult;

const message = (key: ValidationMessageKey, params: Record<string, string | number> = {}): string => formatValidationMessage(key, params);

const text = (value: unknown): string => normalizeDigits(String(value).trim());

const toNumber = (value: unknown): number => (typeof value === 'number' ? value : Number(text(value).replace(/,/g, '')));

/** The field must have a value. `0` and `false` count as values. */
export const required = (): FieldRule => (value) => !isEmptyValue(value) || message('required');

export const minLength =
  (min: number): FieldRule =>
  (value) =>
    isEmptyValue(value) || text(value).length >= min || message('minLength', { min });

export const maxLength =
  (max: number): FieldRule =>
  (value) =>
    isEmptyValue(value) || text(value).length <= max || message('maxLength', { max });

/** Exact number of characters (e.g. fixed-length codes). */
export const length =
  (length: number): FieldRule =>
  (value) =>
    isEmptyValue(value) || text(value).length === length || message('length', { length });

/** Digits only (Persian digits accepted). */
export const digits = (): FieldRule => (value) => isEmptyValue(value) || /^\d+$/.test(text(value)) || message('digits');

/** A finite number, optionally with thousands separators. */
export const numeric = (): FieldRule => (value) => isEmptyValue(value) || Number.isFinite(toNumber(value)) || message('numeric');

export const min =
  (min: number): FieldRule =>
  (value) =>
    isEmptyValue(value) || (Number.isFinite(toNumber(value)) && toNumber(value) >= min) || message('min', { min });

export const max =
  (max: number): FieldRule =>
  (value) =>
    isEmptyValue(value) || (Number.isFinite(toNumber(value)) && toNumber(value) <= max) || message('max', { max });

/** Simple e-mail shape check; the backend remains authoritative. */
export const email = (): FieldRule => (value) =>
  isEmptyValue(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim()) || message('email');

/**
 * Custom pattern. `messageKey` is a key in ./messages.ts; add a dedicated key
 * instead of reusing a misleading one.
 */
export const pattern =
  (pattern: RegExp, messageKey: ValidationMessageKey = 'pattern'): FieldRule =>
  (value) =>
    isEmptyValue(value) || pattern.test(text(value)) || message(messageKey);

/** Iranian national code: 10 digits with checksum (Real) or 11 digits (Legal). */
export const nationalCode =
  (customerType: 'Real' | 'Legal' = 'Real'): FieldRule =>
  (value) =>
    isEmptyValue(value) || NationalCodeValidator.isValid(text(value), customerType) || message('nationalCode');

export const rules = { required, minLength, maxLength, length, digits, numeric, min, max, email, pattern, nationalCode };
