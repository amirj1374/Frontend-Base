/**
 * Persian validation messages — the single source for every rule in rules.ts.
 * Placeholders use `{name}` and are filled by `formatValidationMessage`.
 * Add a new key here (never inline a message in a component) when a form needs
 * a dedicated message, e.g. for `rules.pattern(regex, 'myKey')`.
 */
export const validationMessages = {
  required: 'تکمیل این فیلد الزامی است.',
  minLength: 'حداقل {min} نویسه وارد کنید.',
  maxLength: 'حداکثر {max} نویسه مجاز است.',
  length: 'این فیلد باید دقیقاً {length} نویسه باشد.',
  digits: 'فقط عدد وارد کنید.',
  numeric: 'یک عدد معتبر وارد کنید.',
  min: 'مقدار باید حداقل {min} باشد.',
  max: 'مقدار باید حداکثر {max} باشد.',
  email: 'نشانی پست الکترونیک معتبر نیست.',
  pattern: 'قالب مقدار واردشده معتبر نیست.',
  nationalCode: 'کد ملی معتبر نیست.',
  serverRejected: 'اطلاعات ارسال‌شده توسط سرور پذیرفته نشد.'
} as const;

export type ValidationMessageKey = keyof typeof validationMessages;

export function formatValidationMessage(key: ValidationMessageKey, params: Record<string, string | number> = {}): string {
  return validationMessages[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : placeholder
  );
}
