/**
 * Persian UI messages for Frontend-Base (Persian-only application).
 *
 * Use these for text shared by more than one component or likely to be reused;
 * reference them directly in templates and scripts, e.g. `{{ messages.common.retry }}`.
 * Strings with placeholders use `{name}` and are filled by `formatMessage`.
 * Validation messages live in src/forms/messages.ts.
 */
/** Keeps key paths type-checked while exposing every message as a plain `string`. */
type MessageTree<T> = { readonly [K in keyof T]: T[K] extends string ? string : MessageTree<T[K]> };

const persianMessages = {
  collateral: {
    navigationGroup: 'وثایق',
    title: 'اطلاعات پایه وثیقه',
    type: 'نوع وثیقه',
    code: 'کد نوع وثیقه',
    group: 'گروه وثیقه',
    groupId: 'شناسه گروه وثیقه',
    groupHelp: 'شناسه گروه را از سامانه مرجع وارد کنید.',
    submit: 'ثبت ارتباط',
    createTitle: 'ثبت ارتباط وثیقه',
    refreshFailed: 'ارتباط ثبت شد، اما دریافت فهرست ناموفق بود. برای مشاهدهٔ تغییرات، فهرست را دوباره دریافت کنید.',
    invalidData: 'اطلاعات وثیقه معتبر نیست.',
    unknownOutcome: 'نتیجهٔ ثبت مشخص نیست. پیش از تلاش مجدد فهرست را بررسی کنید.',
    success: 'ارتباط با موفقیت ثبت شد.',
    saveError: 'ثبت ارتباط انجام نشد.',
    loadError: 'دریافت اطلاعات وثیقه انجام نشد.',
    empty: 'اطلاعاتی برای نمایش وجود ندارد.'
  },
  common: {
    loading: 'لطفا منتظر بمانید',
    retry: 'تلاش مجدد',
    no: 'خیر',
    yes: 'بله',
    search: 'جستجو',
    select: 'انتخاب',
    clear: 'پاک کردن',
    unknown: 'نامشخص',
    saveSuccess: 'تنظیمات با موفقیت ذخیره شد',
    saveError: 'خطا در ذخیره تنظیمات',
    sentPayload: 'رشتهٔ ارسال‌شده: {payload}'
  },
  profile: { search: 'جستجو', notifications: 'فعال‌سازی اعلان‌ها', settings: 'تنظیمات کاربری', account: 'پروفایل', logout: 'خروج' },
  navigation: {
    appTitle: 'سامانه بانکی',
    dashboard: 'داشبورد',
    searchMenus: 'جستجوی منو (Ctrl+K)',
    fixturePageTitle: 'صفحه نمونه منو',
    fixturePageNote: 'این صفحه فقط برای آزمون ناوبری در حالت توسعه (DEMO) است و داده واقعی ندارد.'
  },
  notifications: {
    all: 'همه اعلان‌ها',
    new: 'جدید',
    unread: 'خوانده نشده',
    other: 'دیگر',
    markAllRead: 'علامت‌گذاری همه به‌عنوان خوانده‌شده',
    system: 'اطلاعیه سیستم',
    minutesAgo: '{count} دقیقه قبل',
    description: 'زیرساخت پروژهٔ فرانت؛ اعلان‌ها در این بخش نمایش داده می‌شوند.',
    viewAll: 'نمایش همه'
  },
  login: {
    username: 'نام کاربری',
    password: 'رمز عبور',
    remember: 'ذخیره رمز عبور',
    forgot: 'فراموشی رمز عبور',
    submit: 'وارد شوید',
    usernameRequired: 'نام کاربری را وارد نمایید',
    usernameInvalid: 'نام کاربری صحیح نیست',
    passwordRequired: 'رمز عبور وارد نشده است',
    passwordLength: 'رمز عبور باید کمتر از ۱۰ کاراکتر باشد'
  },
  register: {
    title: 'ایجاد حساب',
    subtitle: 'برای ادامه اطلاعات خود را وارد کنید',
    google: 'ثبت‌نام با گوگل',
    or: 'یا',
    emailSignup: 'ثبت‌نام با ایمیل',
    firstName: 'نام',
    lastName: 'نام خانوادگی',
    email: 'ایمیل / نام کاربری',
    agree: 'موافقم با',
    terms: 'قوانین و شرایط',
    submit: 'ثبت‌نام',
    existing: 'حساب کاربری دارید؟',
    emailRequired: 'ایمیل الزامی است',
    emailInvalid: 'ایمیل معتبر نیست',
    passwordRequired: 'رمز عبور الزامی است',
    passwordLength: 'رمز عبور باید کمتر از ۱۰ کاراکتر باشد'
  },
  settings: { title: 'مدیریت سیستم', general: 'تنظیمات عمومی پروژه', name: 'نام', description: 'توضیحات', value: 'مقدار' },
  dashboard: {
    loadingUser: 'در حال بارگذاری اطلاعات کاربر…',
    loadError: 'خطا در بارگذاری اطلاعات',
    role: 'نقش / سمت',
    fullName: 'نام و نام خانوادگی',
    branch: 'شعبه',
    totalBalance: 'رسوب کل',
    chart: 'نمونه چارت',
    chartSample: 'نمونه',
    period: 'بازه زمانی',
    daily: 'روزانه',
    previousMonth: 'ماه گذشته',
    previousTwoMonths: 'دو ماه گذشته',
    previousThreeMonths: 'سه ماه گذشته',
    noData: 'داده‌ای موجود نیست',
    dataLoadIssue: 'دریافت اطلاعات با مشکل مواجه شد.',
    dataLoadError: 'خطا در دریافت اطلاعات.',
    callRecords: 'کل سوابق مکاتبات پرونده',
    requestReceived: 'دریافت درخواست',
    postalAssigned: 'تخصیص شناسه پستی',
    successfulVisit: 'مراجعه موفق',
    unsuccessfulVisit: 'مراجعه ناموفق',
    registered: 'ثبت شده',
    invalidSerial: 'سریال نامعتبر',
    duplicateSerial: 'سریال تکراری',
    invalidDestination: 'مقصد نامعتبر',
    invalidRecipientAddress: 'آدرس گیرنده نامعتبر',
    duplicateTracking: 'کد رهگیری تکراری',
    invalidRecipient: 'گیرنده نامعتبر',
    unknownCommitment: 'متعهد نامشخص',
    unknownError: 'خطای نامشخص',
    readyToSend: 'آماده ارسال',
    invalidUserCode: 'کد کاربری نامعتبر',
    invalidData: 'دیتای نامعتبر'
  },
  errors: {
    notFound: 'صفحه مورد نظر یافت نشد',
    backHome: 'بازگشت به صفحه اصلی',
    home: 'صفحه اصلی',
    forbidden: '403 - دسترسی غیرمجاز',
    forbiddenDescription: 'شما مجوز دسترسی به این صفحه را ندارید',
    forbiddenHelp: 'لطفاً با مدیر سیستم تماس بگیرید یا به صفحهٔ اصلی برگردید',
    auth: '401 - خطا در احراز هویت',
    authUnavailable: 'سرویس احراز هویت در دسترس نیست',
    authHelp: 'لطفاً صفحه را مجدداً بارگذاری کنید یا با مدیر سیستم تماس بگیرید',
    details: 'جزئیات خطا:',
    unknownAuth: 'خطای نامشخص در احراز هویت',
    retry: 'تلاش مجدد',
    /** Startup (fatal) failure content by error kind. See errors/fatalErrorContent.ts. */
    fatal: {
      configuration: {
        title: 'پیکربندی برنامه نامعتبر است',
        description: 'تنظیمات اجرای برنامه ناقص یا نامعتبر است.',
        help: 'لطفاً با پشتیبانی فنی تماس بگیرید.'
      },
      network: {
        title: 'ارتباط با سرور برقرار نشد',
        description: 'اتصال شبکه یا در دسترس بودن سرور را بررسی کنید.',
        help: 'پس از برقراری اتصال، دوباره تلاش کنید.'
      },
      server: {
        title: 'خطای سرور',
        description: 'سرور در حال حاضر قادر به پاسخ‌گویی نیست.',
        help: 'چند لحظه بعد دوباره تلاش کنید یا با پشتیبانی فنی تماس بگیرید.'
      },
      general: {
        title: 'راه‌اندازی برنامه ناموفق بود',
        description: 'برنامه به دلیل یک خطای پیش‌بینی‌نشده راه‌اندازی نشد.',
        help: 'لطفاً صفحه را مجدداً بارگذاری کنید یا با پشتیبانی فنی تماس بگیرید.'
      },
      unknownDetail: 'خطای نامشخص'
    }
  },
  showcase: {
    title: 'نمونهٔ کامپوننت‌های UI Kit',
    subtitle: 'همهٔ اجزا با رنگ، فونت، radius و حالت روشن/تاریک فعلی هماهنگ هستند.',
    action: 'عملیات نمونه',
    filters: 'فیلتر و جستجو',
    search: 'عبارت جستجو',
    status: 'وضعیت',
    date: 'تاریخ ثبت',
    all: 'همه',
    active: 'فعال',
    inactive: 'غیرفعال',
    sampleInfo: 'اطلاعات نمونه',
    formDescription: 'چینش فرم به‌صورت واکنش‌گرا از دو ستون به یک ستون تبدیل می‌شود.',
    fullName: 'نام و نام خانوادگی',
    phone: 'شماره تماس',
    email: 'پست الکترونیک',
    category: 'دسته‌بندی',
    optionOne: 'گزینهٔ اول',
    optionTwo: 'گزینهٔ دوم',
    states: 'وضعیت‌ها',
    reviewing: 'در حال بررسی',
    approved: 'تأیید شده',
    needsAction: 'نیازمند اقدام',
    draft: 'پیش‌نویس',
    files: 'فایل‌های انتخاب‌شده',
    emptyTitle: 'داده‌ای برای نمایش وجود ندارد',
    emptyDescription: 'برای شروع، یک مورد جدید ایجاد کنید.',
    create: 'ایجاد مورد',
    confirmTitle: 'انجام عملیات نمونه؟',
    confirmDescription: 'این دیالوگ تنها رفتار و ظاهر تأیید عملیات را نمایش می‌دهد.',
    confirm: 'تأیید',
    guide: 'راهنمای استفاده.pdf',
    sampleImage: 'تصویر نمونه.png',
    saved: 'تغییرات ذخیره شد',
    savedDescription: 'تنظیمات نمایشی با موفقیت ثبت شد.',
    now: 'اکنون',
    ready: 'نمونهٔ آماده',
    readyDescription: 'کامپوننت‌های عمومی برای بررسی آماده‌اند.',
    minutesAgo: '۵ دقیقه قبل',
    tableTitle: 'جدول داده',
    tableMode: 'الگوی جدول',
    atlas: {
      name: 'جدول اطلس | چهار فرم مستقل',
      layout: 'چیدمان فرم‌ها',
      continuous: 'پیوسته',
      accordion: 'آکاردئونی',
      tabs: 'زبانه‌ای',
      stepper: 'مرحله‌ای',
      help: 'چیدمان را انتخاب کنید و فرم‌های ایجاد، ویرایش، فیلتر و نمایش را باز کنید. داده‌ها آزمایشی‌اند و با خروج از این نمونه پاک می‌شوند.',
      create: 'ایجاد ردیف',
      edit: 'ویرایش ردیف',
      view: 'مشاهدهٔ ردیف',
      filter: 'فیلتر ردیف‌ها',
      info: 'مشخصات ردیف',
      details: 'مبلغ و وضعیت',
      id: 'شناسهٔ ردیف',
      description: 'توضیحات',
      search: 'جست‌وجوی عنوان',
      criteria: 'وضعیت ردیف',
      applied: 'فیلتر فعال',
      save: 'ذخیرهٔ تغییرات',
      empty: 'بدون توضیحات'
    },
    readOnly: 'فقط نمایش',
    standardEditor: 'ثبت و ویرایش استاندارد',
    customEditor: 'فرم اختصاصی با ثبت استاندارد',
    managedEditor: 'فرم و ثبت اختصاصی',
    lookup: 'انتخاب ردیف',
    chosenRow: 'ردیف انتخاب‌شده',
    sampleSaveFailed: 'برای ثبت نمونه عنوان را وارد کنید.',
    tableName: 'عنوان',
    tableAmount: 'مبلغ (ریال)',
    sampleRowOne: 'ردیف نمونهٔ اول',
    sampleRowTwo: 'ردیف نمونهٔ دوم',
    loaderDemo: 'نمایش لودینگ'
  },
  adaptiveForm: {
    layoutHelp:
      'در تنظیمات پوسته، زبانهٔ «سبک» را باز کنید. در بخش «چیدمان فرم‌ها» یک گزینه را انتخاب کنید و «اعمال و ذخیره تنظیمات» را بزنید. مقادیر و خطاهای فرم هنگام تغییر چیدمان حفظ می‌شوند.',
    demoHelp: 'این صفحه برای نمایش رفتار فرم در محیط توسعه است.'
  }
} as const;

export const messages: MessageTree<typeof persianMessages> = persianMessages;

/** Fills `{name}` placeholders, e.g. formatMessage(messages.notifications.minutesAgo, { count: 5 }). */
export function formatMessage(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : placeholder));
}
