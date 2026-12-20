import { describe, expect, it } from 'vitest';
import { extractServerValidationErrors } from './serverErrors';

// Synthetic payloads covering the recognized shapes (see the integration-point note in serverErrors.ts).
describe('extractServerValidationErrors', () => {
  it('reads Spring/JHipster-style fieldErrors', () => {
    expect(
      extractServerValidationErrors({
        title: 'Method argument not valid',
        fieldErrors: [
          { field: 'amount', message: 'must be positive' },
          { field: 'amount', message: 'too large' }
        ]
      })
    ).toEqual({ fields: { amount: ['must be positive', 'too large'] }, form: [] });
  });

  it('reads list-style errors and violations', () => {
    expect(extractServerValidationErrors({ errors: [{ path: 'name', message: 'required' }] }).fields).toEqual({ name: ['required'] });
    expect(extractServerValidationErrors({ violations: [{ propertyPath: 'code', message: 'invalid' }] }).fields).toEqual({
      code: ['invalid']
    });
  });

  it('reads map-style errors', () => {
    expect(extractServerValidationErrors({ errors: { name: 'required', code: ['a', 'b'] } }).fields).toEqual({
      name: ['required'],
      code: ['a', 'b']
    });
  });

  it('falls back to a form-level message when no field is identified', () => {
    expect(extractServerValidationErrors({ detail: 'Duplicate request' })).toEqual({ fields: {}, form: ['Duplicate request'] });
  });

  it('ignores malformed input without throwing', () => {
    for (const value of [undefined, null, 'text', 42, [], { fieldErrors: 'x' }, { errors: [{ message: 'no field' }] }]) {
      expect(extractServerValidationErrors(value)).toEqual({ fields: {}, form: [] });
    }
  });
});
