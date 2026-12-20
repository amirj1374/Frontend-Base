import { describe, expect, it } from 'vitest';
import { formatMessage, messages } from './messages';

describe('messages', () => {
  it('fills named placeholders and leaves unknown ones untouched', () => {
    expect(formatMessage(messages.notifications.minutesAgo, { count: 5 })).toBe('5 دقیقه قبل');
    expect(formatMessage(messages.common.sentPayload, { payload: 'x' })).toBe('رشتهٔ ارسال‌شده: x');
    expect(formatMessage('{a} و {b}', { a: 1 })).toBe('1 و {b}');
  });

  it('contains Persian text only (the application is Persian-only)', () => {
    const values: string[] = [];
    (function collect(node: unknown) {
      if (typeof node === 'string') values.push(node);
      else if (node && typeof node === 'object') Object.values(node).forEach(collect);
    })(messages);
    expect(values.length).toBeGreaterThan(50);
    // Every message carries Persian script except purely technical values (file names, numbers, codes).
    const withoutPersian = values.filter((value) => !/[؀-ۿ]/.test(value));
    expect(withoutPersian).toEqual([]);
  });
});
