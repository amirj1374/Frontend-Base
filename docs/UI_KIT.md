# استفاده از UI Kit

پکیج استاندارد پروژه:

```bash
bun install --frozen-lockfile
```

همیشه از package root import کنید:

```ts
import { AppCustomizer, AppHeader } from '@amirjalili1374/ui-kit';
```

import از مسیرهای داخلی package یا از sibling repository پشتیبانی نمی‌شود.

## Header و navigation

در سایدبار برنامه، یک خط پیوسته با گوشه‌های گرد و نشانگرهای نورانی مراحل، با رنگ اصلی پوسته از منوی ریشه تا صفحهٔ فعال کشیده می‌شود. با باز و بسته شدن شاخه‌ها و تغییر اندازهٔ سایدبار، مسیر دوباره محاسبه می‌شود.

`VerticalHeader.vue` منوی `AppNavMenuBar` را در اسلات ناوبری `AppHeader` قرار می‌دهد. sidebar،
جستجو و مسیر صفحه از همان مدل فیلترشدهٔ برنامه استفاده می‌کنند. [راهنمای ناوبری](architecture/NAVIGATION.md)
دکمهٔ منوی حساب در هدر هم‌اندازهٔ دکمهٔ اعلان است، با رنگ اصلی تم از آن متمایز می‌شود و نام دسترس‌پذیر فارسی دارد.
رنگ اعلان، جست‌وجوی موبایل و تنظیمات پوسته نیز از رنگ‌های معنایی تم گرفته می‌شود؛ دکمهٔ منو رنگ ثانویه را حفظ می‌کند.
دکمهٔ تنظیمات پوسته با طیف ملایمی از رنگ اصلی و رنگ تأکیدی تم مشخص می‌شود.

## کنترل‌های ظاهری Customizer

`CustomizerPanel.vue` از `AppCustomizer` استفاده می‌کند و رخداد `save` را به API برنامه وصل می‌کند.
در پنل برنامه، عنوان هنگام اسکرول در دسترس می‌ماند و پیش‌نمایش چیدمان‌ها از رنگ تم استفاده می‌کند.
گزینهٔ انتخاب‌شدهٔ چیدمان با حاشیه و زمینهٔ رنگ اصلی تم مشخص می‌شود.
نمونه‌های زیر برای استفادهٔ مستقل از کنترل‌های UI Kit هستند.

`AppCustomizerControls` چهار state کنترل‌شده دارد و با `apply-preview` می‌تواند CSS variableهای عمومی را فوراً روی document root اعمال کند.

```vue
<AppCustomizerControls
  :text-field-border-radius="customizer.textFieldBorderRadius"
  :text-field-variant="customizer.textFieldVariant"
  :text-field-height="customizer.uiDensity"
  :text-scale="customizer.textScale"
  :apply-preview="false"
  :show-actions="false"
  @update:text-field-border-radius="customizer.SET_TEXT_FIELD_BORDER_RADIUS"
  @update:text-field-variant="customizer.SET_TEXT_FIELD_VARIANT"
  @update:text-field-height="customizer.SET_UI_DENSITY"
  @update:text-scale="customizer.SET_TEXT_SCALE"
/>
```

| Prop | مقدارها |
| --- | --- |
| `textFieldVariant` | `outlined`، `filled`، `solo`، `plain`، `underlined` |
| `textFieldHeight` | `compact`، `default`، `comfortable` |
| `textFieldBorderRadius` | عدد 0 تا 24 |
| `textScale` | عدد 85 تا 115 |

برای CTA ثابت پایین drawer از `AppCustomizerSubmit` استفاده کنید:

```vue
<AppCustomizerSubmit @apply="saveSupportedCustomizerSettings" />
```

## DataTable و componentهای پایه

`CustomDataTableV2` / `CustomDataTable`، `ConfirmDialog`، `CustomAutocomplete`، `MoneyInput`، `ShamsiDatePicker` و cardهای پایه از index package export شده‌اند. نمونه‌های کنترل مجوز، route و service در [EXAMPLES.md](EXAMPLES.md) قرار دارند.

## CSS

استایل اختصاصی کامپوننت‌های برنامه در فایل مستقل کنار کامپوننت قرار دارد؛ محدودهٔ `scoped` در اتصال فایل حفظ می‌شود.

Kit style را فقط یک‌بار در application import کنید:

```ts
import '@amirjalili1374/ui-kit/dist/style.css';
```

اگر application خودش preview را کنترل می‌کند، `apply-preview="false"` بگذارید تا watcherهای application تنها منبع تغییر document root باشند.
