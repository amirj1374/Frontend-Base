import type { NavNode } from '@amirjalili1374/ui-kit/layout';

/**
 * DEVELOPMENT-ONLY navigation fixture (stress test for the sidebar, palette and breadcrumbs).
 *
 * - Loaded lazily only by a DEMO-auth development server (see useAppNavigation.ts); production
 *   builds never import it.
 * - Synthetic sample menus: NOT the real banking menu, NO permissions, every route opens the
 *   generic fixture page under /dev/navigation/.
 * - 13 modules (one with very long labels), ~65 groups, ~480 pages, five levels including the root.
 */
const MODULES: Array<[string, string, string[]]> = [
  ['deposit', 'سپرده', ['افتتاح حساب', 'برداشت', 'واریز', 'انسداد', 'رفع انسداد', 'صورت‌حساب']],
  ['lending', 'تسهیلات', ['ثبت درخواست', 'تخصیص', 'پرداخت', 'بازپرداخت', 'تقسیط مجدد', 'تسویه']],
  ['collateral', 'وثایق', ['ثبت وثیقه', 'آزادسازی', 'تعویض', 'ارزیابی', 'استعلام', 'فهرست']],
  ['guarantee', 'ضمانت‌نامه', ['صدور', 'تمدید', 'ابطال', 'ضبط', 'افزایش مبلغ', 'کاهش مبلغ']],
  ['lc', 'اعتبار اسنادی', ['گشایش', 'اصلاحیه', 'معامله اسناد', 'پرداخت', 'بستن پرونده', 'گزارش']],
  ['transfer', 'حواله', ['حواله ساتنا', 'حواله پایا', 'حواله ارزی', 'برگشت حواله', 'پیگیری', 'تایید']],
  ['cards', 'کارت', ['صدور کارت', 'المثنی', 'مسدودی', 'تغییر رمز', 'شارژ', 'تراکنش‌ها']],
  ['cheque', 'چک و چکاوک', ['صدور دسته‌چک', 'ثبت چک', 'برگشت چک', 'وصول', 'استعلام صیاد', 'گزارش']],
  ['accounting', 'حسابداری', ['سند دستی', 'تراز', 'دفتر کل', 'بستن روزانه', 'مغایرت', 'اصلاح سند']],
  ['reports', 'گزارش‌ها', ['گزارش روزانه', 'گزارش ماهانه', 'گزارش مدیریتی', 'شاخص‌ها', 'معوقات', 'آمار شعب']],
  ['branches', 'مدیریت شعب', ['شعب', 'کاربران', 'نقش‌ها', 'ساعت کاری', 'صندوق', 'تحویل و تحول']],
  ['settings', 'تنظیمات سیستم', ['پارامترها', 'نرخ‌ها', 'کارمزدها', 'تقویم کاری', 'پیام‌ها', 'لاگ‌ها']],
  // Very long labels (layout stress: wrapping, adaptive sidebar width, flyouts, breadcrumbs).
  [
    'longtitles',
    'مدیریت جامع فرایندهای اعتباری، تعهدات و پیگیری مطالبات شعب سراسر کشور',
    [
      'ثبت و بررسی درخواست تسهیلات خرد و کلان مشتریان حقیقی و حقوقی',
      'استعلام یکپارچه سوابق اعتباری و چک‌های برگشتی از سامانه‌های بانک مرکزی',
      'تخصیص سقف اعتباری و تأیید چندمرحله‌ای کمیته اعتباری شعبه و منطقه',
      'گزارش تحلیلی سررسید اقساط معوق و مطالبات مشکوک‌الوصول به تفکیک شعبه'
    ]
  ]
];

const GROUPS = ['عملیات اصلی', 'استعلام‌ها', 'گزارش‌ها', 'تنظیمات', 'بایگانی'];
const DEEP_PAGES = ['جدید', 'ویرایش', 'تایید', 'فهرست'];
/** Two-digit module code keeps sample aliases unique (e.g. module 10 vs module 1 + group 0). */
const code = (moduleIndex: number) => String(moduleIndex + 1).padStart(2, '0');

export const devNavigationFixture: NavNode[] = [
  {
    id: 'dev',
    title: 'نمونه منوهای توسعه',
    aliases: ['fixture', 'dev', 'نمونه'],
    order: 100,
    children: [
      { id: 'dev.adaptive-form', title: 'نمایش فرم تطبیقی', aliases: ['adaptive form', 'فرم تطبیقی'], to: '/dev/adaptive-form', order: -1 },
      ...MODULES.map(([moduleKey, moduleTitle, actions], moduleIndex) => ({
        id: `dev.${moduleKey}`,
        title: moduleTitle,
        order: moduleIndex,
        children: GROUPS.map((group, groupIndex) => ({
          id: `dev.${moduleKey}.g${groupIndex}`,
          title: `${group} ${moduleTitle}`,
          children: actions.map((action, actionIndex) => {
            const id = `dev.${moduleKey}.g${groupIndex}.p${actionIndex}`;
            const to = `/dev/navigation/${moduleKey}/${groupIndex}/${actionIndex}`;
            // Every third module/group gets a fourth level to exercise deep drill-down.
            if ((moduleIndex + groupIndex) % 3 === 0 && actionIndex === 0) {
              return {
                id,
                title: `${action} ${moduleTitle}`,
                children: DEEP_PAGES.map((page, pageIndex) => ({
                  id: `${id}.d${pageIndex}`,
                  title: `${page} ${action}`,
                  to: `${to}/${pageIndex}`,
                  aliases: [`WPF-${code(moduleIndex)}${groupIndex}${actionIndex}${pageIndex}`]
                }))
              };
            }
            return { id, title: `${action} ${moduleTitle}`, to, aliases: [`WPF-${code(moduleIndex)}${groupIndex}${actionIndex}`] };
          })
        }))
      }))
    ]
  }
];
