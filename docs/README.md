# راهنمای تیم کاسپین

برای شروع صفحهٔ جدید، [الگوی صفحه و جدول](development/FEATURE_PAGES.md#atlas-start) و [ورودی‌های کیت](UI_KIT.md) را ببینید.

این پوشه مرجع عملی پروژه است. مسیر پیشنهادی برای عضو جدید تیم:

1. [راهنمای پروژه](PROJECT_GUIDE.md) — نصب، اجرای محلی، معماری و قواعد تغییر.
2. [راهنمای UI Kit](UI_KIT.md) — کامپوننت‌های منتشرشده و روش استفاده از آن‌ها.
3. [مثال‌ها](EXAMPLES.md) — نمونهٔ کوتاه برای هر قابلیت زیرساختی و UI.
4. [راهنمای Delivery](DELIVERY.md) — gateهای انتشار و smoke check.

## معماری (`architecture/`)

- [BOOTSTRAP.md](architecture/BOOTSTRAP.md) — ترتیب راه‌اندازی برنامه.
- [AUTHENTICATION.md](architecture/AUTHENTICATION.md) — Keycloak و حالت Demo.
- [PERMISSIONS.md](architecture/PERMISSIONS.md) — منبع مجوز، سیاست دسترسی، route guard و `v-can`.
- [NAVIGATION.md](architecture/NAVIGATION.md) — درخت منو، جستجو، علاقه‌مندی‌ها و مسیر صفحه.
- [HTTP_AND_ERRORS.md](architecture/HTTP_AND_ERRORS.md) — HTTP client، خطاهای راه‌اندازی و خطاهای زمان اجرا.
- [BACKEND_API_CONTRACT.md](architecture/BACKEND_API_CONTRACT.md) — قرارداد پیشنهادی قابل ارسال به بک‌اند برای صفحه‌بندی و پیام‌ها.
- [INFRASTRUCTURE.md](architecture/INFRASTRUCTURE.md) — نمای کلی زیرساخت.

## توسعه (`development/`)

- [DEVELOPMENT.md](DEVELOPMENT.md) — ابزارها و چرخهٔ توسعه.
- [FEATURE_PAGES.md](development/FEATURE_PAGES.md) — مسیر افزودن صفحه، فرم و سرویس.
- [ENVIRONMENTS.md](development/ENVIRONMENTS.md) — modeها، Demo، پیکربندی نامعتبر، build و release.
- [UI_KIT_LOCAL_LINK.md](development/UI_KIT_LOCAL_LINK.md) — اتصال محلی به مخزن UI Kit بدون انتشار.
- [FORMS.md](development/FORMS.md) — فرم‌ها، قواعد اعتبارسنجی و خطاهای سرور.
- [گزارش اطلاعات پایه درخواست مصوبه برای بک‌اند](development/LENDING_APPROVAL_LOOKUPS.md)
- [LOADING.md](development/LOADING.md) — لودینگ مسدودکننده.
- [TESTING.md](development/TESTING.md) — دستورهای کیفیت، تست یکپارچگی و چک‌لیست مرورگر.
- [CODE_QUALITY.md](development/CODE_QUALITY.md) — ESLint، Prettier، TypeScript و وضعیت فعلی.

## قراردادهای مهم

- مدیر بسته **Bun** است (`packageManager` در `package.json`)؛ نسخهٔ Node در `.nvmrc`.
- نصب تکرارپذیر: `bun install --frozen-lockfile`. فایل `bun.lock` همیشه commit می‌شود.
- UI Kit از پکیج منتشرشدهٔ `@amirjalili1374/ui-kit` (نسخه در `package.json`) مصرف می‌شود. برای
  آزمودن تغییرات محلی UI Kit فقط از [اتصال محلی](development/UI_KIT_LOCAL_LINK.md) استفاده کنید؛
  import مستقیم از سورس UI Kit مجاز نیست.
- endpoint، DTO، permission code و رفتار صفحه‌های کسب‌وکار را هنگام کار زیرساختی تغییر ندهید.
- همهٔ متن‌های کاربر فارسی و از `src/messages.ts` هستند؛ چیدمان RTL است.
