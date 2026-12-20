import { describe, expect, it } from 'vitest';
import { isEmptyValue, normalizeDigits, rules } from './rules';
import { formatValidationMessage, validationMessages } from './messages';

describe('validation rules', () => {
  it('required rejects only empty values and returns the Persian message', () => {
    const required = rules.required();
    for (const empty of [null, undefined, '', '   ', []]) expect(required(empty)).toBe(validationMessages.required);
    for (const filled of ['x', 0, false, ['a']]) expect(required(filled)).toBe(true);
  });

  it('optional rules accept empty values so they compose with required', () => {
    for (const rule of [
      rules.minLength(3),
      rules.maxLength(3),
      rules.length(3),
      rules.digits(),
      rules.numeric(),
      rules.min(1),
      rules.max(1),
      rules.email(),
      rules.pattern(/^a$/),
      rules.nationalCode()
    ]) {
      expect(rule('')).toBe(true);
      expect(rule(null)).toBe(true);
    }
  });

  it('length rules interpolate their limits', () => {
    expect(rules.minLength(3)('ab')).toBe(formatValidationMessage('minLength', { min: 3 }));
    expect(rules.maxLength(2)('abc')).toBe('حداکثر 2 نویسه مجاز است.');
    expect(rules.length(4)('123')).toBe(formatValidationMessage('length', { length: 4 }));
    expect(rules.length(4)('1234')).toBe(true);
  });

  it('accepts Persian and Arabic-Indic digits wherever digits are expected', () => {
    expect(normalizeDigits('۱۲۳٤٥')).toBe('12345');
    expect(rules.digits()('۰۹۱۲۳۴۵۶۷۸۹')).toBe(true);
    expect(rules.digits()('12a')).toBe(validationMessages.digits);
    expect(rules.length(3)('۱۲۳')).toBe(true);
    expect(rules.min(10)('۲۰')).toBe(true);
  });

  it('numeric range rules handle numbers, separators and invalid input', () => {
    expect(rules.numeric()('1,250,000')).toBe(true);
    expect(rules.numeric()('abc')).toBe(validationMessages.numeric);
    expect(rules.min(5)(4)).toBe(formatValidationMessage('min', { min: 5 }));
    expect(rules.max(5)('6')).toBe(formatValidationMessage('max', { max: 5 }));
    expect(rules.max(5)('abc')).toBe(formatValidationMessage('max', { max: 5 }));
  });

  it('validates national codes with correct (Vuetify) semantics', () => {
    // Synthetic codes built to satisfy / violate the public checksum algorithm.
    expect(rules.nationalCode()('0013542419')).toBe(true);
    expect(rules.nationalCode()('۰۰۱۳۵۴۲۴۱۹')).toBe(true);
    expect(rules.nationalCode()('0013542418')).toBe(validationMessages.nationalCode);
    expect(rules.nationalCode()('1111111111')).toBe(validationMessages.nationalCode);
    expect(rules.nationalCode('Legal')('10101010101')).toBe(true);
  });

  it('pattern and email use dedicated messages', () => {
    expect(rules.pattern(/^IR\d{2}$/)('IR1')).toBe(validationMessages.pattern);
    expect(rules.pattern(/^\d+$/, 'digits')('x')).toBe(validationMessages.digits);
    expect(rules.email()('user@example.test')).toBe(true);
    expect(rules.email()('user@')).toBe(validationMessages.email);
  });

  it('isEmptyValue treats 0 and false as values', () => {
    expect(isEmptyValue(0)).toBe(false);
    expect(isEmptyValue(false)).toBe(false);
    expect(isEmptyValue('  ')).toBe(true);
  });
});
