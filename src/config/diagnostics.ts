import { AUTH_MODES, RuntimeConfigurationError } from './schema';

export interface DiagnosticContext {
  /** Development build: name the key and the file to fix. Production stays generic. */
  dev: boolean;
  /** Vite mode, used to point at `.env.<mode>`. */
  mode: string;
}

/**
 * Persian, user-facing description of a configuration failure for the fatal view.
 *
 * - Development: names the offending variable and the `.env` file to fix, so a
 *   broken local setup is diagnosed immediately instead of a blank page.
 * - Production: generic text only (release builds already reject invalid config
 *   at build time; nothing about the deployment is disclosed).
 * - Never includes the configured VALUE, which may be sensitive.
 */
export function describeConfigurationError(error: RuntimeConfigurationError, context: DiagnosticContext): string {
  const generic = 'تنظیمات اجرای برنامه ناقص یا نامعتبر است. لطفاً با پشتیبانی فنی تماس بگیرید.';
  if (!context.dev || !error.key) return generic;

  // LRI…PDI isolates keep Latin tokens (keys, file names) readable inside RTL text.
  const LRI = String.fromCharCode(0x2066);
  const PDI = String.fromCharCode(0x2069);
  const ltr = (token: string) => `${LRI}${token}${PDI}`;
  const key = `«${ltr(error.key)}»`;
  const problem = (() => {
    switch (error.reason) {
      case 'missing':
        return `مقدار ${key} تعریف نشده است.`;
      case 'invalid-url':
        return `مقدار ${key} باید یک آدرس کامل HTTP یا HTTPS باشد.`;
      case 'invalid-value':
        return `مقدار ${key} نامعتبر است. مقادیر مجاز: ${AUTH_MODES.join('، ')}.`;
      case 'not-allowed':
        return `مقدار ${key} برای این نوع اجرا مجاز نیست.`;
      case 'secret-like':
        return `متغیر ${key} نامی شبیه اطلاعات محرمانه دارد و نباید در برنامهٔ سمت کاربر تعریف شود.`;
      default:
        return `مقدار ${key} نامعتبر است.`;
    }
  })();

  const file = `.env.${context.mode}`;
  const local = `${file}.local`;
  return `${problem} آن را در فایل ${ltr(file)} (یا ${ltr(local)} برای تنظیمات محلی) اصلاح کنید و سرور توسعه را دوباره اجرا کنید. راهنما: ${ltr('docs/development/ENVIRONMENTS.md')}`;
}
