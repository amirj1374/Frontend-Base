# Cookbook مثال‌ها

این مثال‌ها کوتاه‌اند و برای copy/paste در feature جدید طراحی شده‌اند.

## 1. Permission برای route، menu و action

```ts
import { useAccess } from '@/composables/useAccess';

const { can } = useAccess();
// approvedPermission comes from the approved backend contract.
const canCreate = computed(() => can(approvedPermission));
```

```vue
<v-btn v-if="canCreate">ثبت درخواست</v-btn>
```

برای مجموعه permissionها از policy مشترک استفاده کنید؛ permission code جدید را فقط با قرارداد backend اضافه کنید.

## 2. route محافظت‌شده

```ts
{
  path: '/example',
  name: 'example',
  component: () => import('@/views/example/ExamplePage.vue'),
  meta: { requiresAuth: true, permission: approvedPermission }
}
```

Router guard مجوز را ارزیابی می‌کند؛ guard موازی در صفحه نسازید.

## 3. service با transport canonical

```ts
import axiosInstance from '@/services/axiosInstance';

const response = await axiosInstance.get('/example');
```

در component مستقیماً Axios جدید نسازید. خطاهای API از normalizer برنامه عبور می‌کنند.

## 4. منوی صفحه

مدخل را در `productionNavigation` اضافه کنید. `FullLayout.vue` مدل مشترک را برای sidebar،
منوی هدر و جستجو فراهم می‌کند. [راهنمای ناوبری](architecture/NAVIGATION.md)

## 5. UI Kit Customizer

```vue
<AppCustomizerControls
  :text-field-border-radius="radius"
  :text-field-variant="variant"
  :text-field-height="height"
  :text-scale="scale"
  @update:text-field-border-radius="radius = $event"
  @update:text-field-variant="variant = $event"
  @update:text-field-height="height = $event"
  @update:text-scale="scale = $event"
  @apply="save"
/>
```

## 6. تست feature جدید

```bash
bun run typecheck
bun run test
bun run build
git diff --check
```

نمونهٔ زندهٔ کامپوننت‌ها (جدول داده، فرم، دیالوگ، لودینگ) در مسیر `/components` (`src/views/ComponentShowcase.vue`) قرار دارد.

<a id="table-patterns"></a>

## پنج الگوی ساخت جدول

در صفحهٔ نمونهٔ کامپوننت‌ها، از انتخابگر «الگوی جدول» نمونه را تغییر دهید. نمونه‌ها از دادهٔ حافظهٔ مرورگر استفاده می‌کنند. کد تعاملی در src/components/sections/showcase/TableExamples.vue و فرم در ExampleEditor.vue است. کلاینت آزمایشی را به صفحهٔ واقعی انتقال ندهید.

برای مثال‌های زیر، headers از نوع Header[]، آدرس listUrl از سرویس صفحه و axiosInstance از @/services/axiosInstance هستند. برای سازگاری با نسخهٔ منتشرشده، مثال‌های زیر ارتفاع و آدرس را کامل می‌دهند. در نسخهٔ محلی DX 2 ارتفاع پیش‌فرض ۴۸۰ پیکسل است و نمایش آرایهٔ محلی به آدرس نیاز ندارد. نام و مجوز عملیات باید از قرارداد واقعی همان صفحه بیایند.

### نمونهٔ تعاملی جدول اطلس

در مسیر /components از «الگوی جدول» گزینهٔ «جدول اطلس | چهار فرم مستقل» را انتخاب کنید. این گزینه با UI Kit محلی دارای createForm فعال می‌شود. در بستهٔ قدیمی پنج الگوی قبلی در دسترس می‌مانند.

چیدمان پیوسته، آکاردئونی، زبانه‌ای یا مرحله‌ای را بالای جدول انتخاب کنید. این انتخاب روی تنظیمات پوسته اثری ندارد. هر فرم دو بخش دارد و دکمه‌های پایین با همان چیدمان وسط‌چین AppForm در وثیقه و سایر فرم‌های تطبیقی نمایش داده می‌شوند.

| عملیات | روش بررسی | نتیجه |
|---|---|---|
| ایجاد | ابتدا عنوان را خالی بگذارید، سپس عنوان، مبلغ ۱۲۳ و وضعیت را وارد کنید | فرم خالی خطا می‌دهد. ردیف معتبر با مبلغ 123 اضافه می‌شود. |
| ویرایش | عنوان یک ردیف را عوض کنید و ذخیره کنید | همان ردیف تغییر می‌کند و شناسه ثابت می‌ماند. |
| فیلتر | بخشی از عنوان و وضعیت را اعمال کنید. سپس فیلتر دیگری را لغو کنید. | فقط ردیف‌های منطبق دیده می‌شوند و لغو، معیار قبلی را حفظ می‌کند. پاک‌سازی همهٔ ردیف‌ها را برمی‌گرداند. |
| نمایش | جزئیات همان ردیف را در هر دو بخش ببینید | داده‌ها فقط خواندنی‌اند و دکمهٔ ثبت وجود ندارد. |

در حالت مرحله‌ای ابتدا روی «بعدی» بزنید. ذخیره فقط در آخرین مرحله ممکن است. داده‌ها با عوض کردن چیدمان باقی می‌مانند و با ترک نمونه بازنشانی می‌شوند. اگر فیلتر فعال است، ردیف تازه فقط در صورت مطابقت دیده می‌شود.

کد نمونه در src/components/sections/showcase/atlas است. CreateForm و EditForm از RecordFields مشترک استفاده می‌کنند. FilterForm پیش‌نویس خود را جدا نگه می‌دارد. ViewForm فقط داده را نمایش می‌دهد. درخواست‌ها در آداپتور حافظه‌ای همین نمونه پاسخ داده می‌شوند.

### ۱. فقط نمایش

~~~vue
<CustomDataTable :headers="headers" :api-resource="listUrl" :axios-instance="axiosInstance"
  :height="480" data-mode="server" :page-size="25" />
~~~

سرور content و page را برمی‌گرداند. برای دادهٔ محلی کامل، data-mode را client بگذارید و items و auto-fetch=false بدهید. هنگام دریافت خودکار کل آرایه از API، auto-fetch را true کنید. در حالت محلی تغییر صفحه و مرتب‌سازی به درخواست جدید نیاز ندارند.

### ۲. ثبت و ویرایش استاندارد

~~~vue
<CustomDataTable :headers="headers" :api-resource="listUrl" :axios-instance="axiosInstance"
  :height="480" data-mode="server" :actions="['create', 'edit']" />
~~~

جدول فرم را از ستون‌ها می‌سازد. اگر قرارداد POST و PUT متفاوت است، از الگوی چهارم استفاده کنید. برای ویرایش کلید یکتا و پایدار لازم است.

### ۳. ظاهر اختصاصی با ثبت استاندارد

~~~vue
<CustomDataTable :headers="headers" :api-resource="listUrl" :axios-instance="axiosInstance"
  :height="480" data-mode="server" :actions="['create', 'edit']" :form-component="Editor" />
~~~

فرم مدل را با modelValue و update:modelValue به جدول بازمی‌گرداند. شناسهٔ ردیف را هنگام تغییر فیلدها حفظ کنید. دکمهٔ ذخیره متعلق به جدول است.

### ۴. فرم و سرویس اختصاصی

نمونهٔ زیر برای UI Kit جدید است. برای نصب قدیمی به مسیر سازگاری وثیقه مراجعه کنید. در setup صفحه تابع ثبت و تبدیل را یک بار تعریف کنید.

~~~ts
import { tableSubmit } from '@/forms'
import { messages } from '@/messages'
import { parseCollateralRows, saveCollateral, collateralListUrl } from '@/services/modules/collateral'
import CollateralGroupForm from '@/components/sections/collateral/CollateralGroupForm.vue'

const submit = tableSubmit(saveCollateral, ['collateralTypeId', 'collateralGroupTypeId'], messages.collateral.saveError)
~~~

~~~vue
<CustomDataTable :headers="headers" :api-resource="collateralListUrl" :axios-instance="axiosInstance"
  :height="550" data-mode="client" :auto-fetch="true" :page-size="25" :unique-key="rowKey"
  :response-mapper="parseCollateralRows" :actions="['create']" :form-component="CollateralGroupForm"
  :form-props="{ types }" :submit-handler="submit" />
~~~

در این قسمت rowKey کلید ترکیبی و types گزینه‌های یکتای کل فهرست‌اند. نمونهٔ کامل در BasicInformation.vue و useCollateralTable.ts است. برای پاسخ نامعتبر خطا بدهید. خود فرم پس از اعتبارسنجی submit را منتشر می‌کند. پس از تأیید ثبت، جدول فهرست را بازخوانی می‌کند. خطای بازخوانی فقط با GET تکرار می‌شود.

### ۵. انتخاب ردیف

~~~vue
<CustomDataTable :headers="headers" :api-resource="listUrl" :axios-instance="axiosInstance"
  :height="480" data-mode="server" selectable unique-key="id" @selection-change="onSelectionChange" />
~~~

رویداد آرایهٔ ردیف‌های انتخاب‌شده را می‌دهد. برای جست‌وجو در پنجره و تأیید نهایی، LookupField.vue را ببینید. پیش‌نویس انتخاب را تا زمان تأیید جدا نگه دارید.

### آزمون نمونه‌ها

با bun run test تست‌های TableExamples.spec.ts و BasicInformation.spec.ts اجرا می‌شوند. هنگام تغییر قرارداد کتابخانه، همین تست‌ها را با اتصال محلی نیز بررسی کنید. در مسیر جدید فقط true ثبت موفق است. قرارداد کامل در [راهنمای فرم‌ها](development/FORMS.md) آمده است.

## شروع سریع با کتابخانهٔ DX 2

پس از ارتقای واقعی بسته یا با اتصال محلی، برای دادهٔ آماده از مثال اول و برای سرویس صفحه‌بندی‌شده از مثال دوم استفاده کنید. در هر صفحه یکی از دو روش کافی است.

~~~vue
<CustomDataTable :headers="headers" :items="rows" data-mode="client" />
<CustomDataTable :headers="headers" :api-resource="listUrl" data-mode="server" />
~~~

در نسخهٔ جدید کلاینت برنامه هنگام راه‌اندازی ثبت می‌شود. در 1.12.0 برای صفحه‌ای که باید با هر دو نسخه اجرا شود، useTableTransport از @/app/tableClient را در setup صدا بزنید و نتیجه را با v-bind به جدول بدهید. نمونهٔ این روش را در LookupField.vue ببینید. برای نمونه‌های درون‌حافظه‌ای Showcase همچنان کلاینت آزمایشی را صریح بدهید.

### آزمون انیمیشن انتخابگر الگو

در /components منوی «الگوی جدول» را باز کنید، به «فرم و ثبت اختصاصی» بروید، عنوان خالی و سپس عنوان معتبر را امتحان کنید. بین دو الگوی فرم اختصاصی چند بار سریع جابه‌جا شوید. در Chrome هنگام بسته شدن سریع منو، Vuetify گاهی هندسه را پس از حذف محتوای منو اندازه می‌گرفت و translate با مقدار NaN می‌ساخت. فقط انتخابگر این صفحه از fade-transition استفاده می‌کند. در Console هشدار Invalid keyframe نباید ظاهر شود. رفتار دیالوگ‌ها و سایر انتخابگرها تغییری نکرده است.
