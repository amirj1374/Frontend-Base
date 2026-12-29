import { it, expect, describe } from 'vitest';
import { toFacility, maximum } from './facilityModel';
import { decimal, amountRule } from '@/forms/facility';
describe('facility form constraints', () => {
  it('converts factoring periods and shares with WPF precision', () => {
    expect(toFacility({ contractCode: '200', factoringProductMaxDuration: '۱۲', factoringServiceSharePercent: '۲۰٫۲۵' }, {})).toMatchObject(
      { factoringProductMaxDuration: 12, factoringServiceSharePercent: 20.25 }
    );
    expect(() => toFacility({ factoringServiceSharePercent: '100.01' }, {})).toThrow();
  });
  it('retains identifiers, version, original times and unknown response flags', () => {
    const original = { facilityId: 7, version: 4, startDate: '2026-03-20 09:00:00.0', activeFlag: false };
    const form = { ...original, startDate: '2026-03-20', endDate: '2026-12-31', interestRateMax: '۱۲٫۵' };
    expect(toFacility(form, original)).toMatchObject({ ...original, endDate: '2026-12-31 00:00:00.0', interestRateMax: 12.5 });
  });
  it('enforces different percentages in the WPF amount boxes', () => {
    expect(decimal(2, 100)('۱۰۰')).toBe(true);
    expect(decimal(2, 100)('1.234')).not.toBe(true);
    expect(decimal(4, 100)('۱٫۲۳۴۵')).toBe(true);
    expect(decimal(4, 100)('100.0001')).not.toBe(true);
    expect(decimal(2, 99.99)(100)).not.toBe(true);
    expect(decimal(2, 999.99)('999.99')).toBe(true);
    expect(maximum('۳۰')('۲۹')).not.toBe(true);
    expect(amountRule(Number.MAX_SAFE_INTEGER + 1)).not.toBe(true);
  });
});
