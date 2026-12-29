import { it, expect } from 'vitest';
import { useCriteriaBuilder } from './useCriteriaBuilder';
import { handleDateRangeFields } from '@/utils/helpers/filterHelpers';
it('preserves zero and false, skips empty filters and round trips lists', () => {
  const { buildCriteria, parseCriteria } = useCriteriaBuilder({
    id: {},
    active: {},
    tags: { operator: 'in' },
    codes: { operator: 'notIn' },
    empty: {},
    text: {},
    missing: {},
    nil: {}
  });
  const original = { id: 0, active: false, tags: ['A', 'B'], codes: ['Z'] };
  const criteria = buildCriteria({ ...original, empty: [], text: '', nil: null });
  expect(criteria).toEqual({ 'id.equals': 0, 'active.equals': false, 'tags.in': 'A,B', 'codes.notIn': 'Z' });
  expect(parseCriteria(criteria)).toEqual(original);
});
it('keeps mapped fields and custom conversion hooks', () => {
  const { buildCriteria, parseCriteria } = useCriteriaBuilder({
    label: { field: 'name', operator: 'contains', transform: (v) => String(v).trim(), parse: (v) => String(v).toUpperCase() },
    custom: { build: (m) => ({ extra: m.custom }), parseCriteria: (c) => c.extra }
  });
  const criteria = buildCriteria({ label: ' ab ', custom: 0 });
  expect(criteria).toEqual({ 'name.contains': 'ab', extra: 0 });
  expect(parseCriteria(criteria)).toEqual({ label: 'AB', custom: 0 });
});
it('round trips zero bounds and preserves partial dates with the legacy helper', () => {
  const { buildDateRanges, parseDateRanges } = useCriteriaBuilder({});
  const fields = ['grantDate', 'dueDate', 'bad'];
  const input = { grantDate: [0, null], dueDate: [null, 0], bad: [1] };
  const result = buildDateRanges(input, fields);
  expect(result).toEqual({ 'grantDate.greaterThanOrEqual': 0, 'dueDate.lessThanOrEqual': 0 });
  expect(parseDateRanges(result, fields)).toEqual({ grantDate: [0, null], dueDate: [null, 0] });
  const target = { existing: 1 };
  expect(handleDateRangeFields(target, input)).toBe(target);
  expect(target).toEqual({ ...result, existing: 1 });
  expect(buildDateRanges({ grantDate: ['', null] }, fields)).toEqual({});
});
