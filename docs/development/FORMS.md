# Forms and Validation Standard

Application forms use UI Kit **`AppForm` and `FormSection`**, with Vuetify's native `rules` and `error-messages` and the helpers in `src/forms`. Each section contains the underlying Vuetify form; there is no second validation library.

## What you get automatically

| Concern | Provided by |
| --- | --- |
| Error outline, tinted field and message | Vuetify error state and theme `error` colour (`src/scss/components/_VField.scss`); the field styling also applies inside teleported dialogs |
| `aria-invalid` / `aria-describedby` on the input | Vuetify |
| RTL layout | `v-locale-provider` in the layout |
| Timing: validate fields only on submit; errors remain until the next submit | `VForm` default `validateOn: 'submit lazy'` (`src/plugins/vuetify.ts`) |
| Persian messages from one place | `src/forms/messages.ts` |
| Focus moves to the first invalid field on submit | `useFormValidation` |
| Backend 400/422 errors shown on the right field | `useFormValidation` + `extractServerValidationErrors` |

## Writing a form

```vue
<script setup lang="ts">
import { reactive } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit';
import { rules, useFormValidation } from '@/forms';
// saveExample is the feature service function, backed by the application's Axios instance.

const model = reactive({ title: '', nationalCode: '', amount: null as number | null });
const { formRef, submit, isSubmitting, errorsFor, clearServerError, formErrors } = useFormValidation();

async function onSubmit() {
  const result = await submit(() => saveExample(model));
  if (result.ok) {
    // success feedback / navigation
  }
}
</script>

<template>
  <AppForm ref="formRef" @submit="onSubmit">
    <FormSection id="details" title="اطلاعات">
    <v-alert v-if="formErrors.length" type="error" variant="tonal" class="mb-4">
      <div v-for="message in formErrors" :key="message">{{ message }}</div>
    </v-alert>

    <v-text-field
      v-model="model.title"
      label="عنوان"
      :rules="[rules.required(), rules.maxLength(100)]"
      :error-messages="errorsFor('title')"
      @update:model-value="clearServerError('title')"
    />

    <v-text-field
      v-model="model.nationalCode"
      label="کد ملی"
      inputmode="numeric"
      :rules="[rules.required(), rules.nationalCode()]"
      :error-messages="errorsFor('nationalCode')"
      @update:model-value="clearServerError('nationalCode')"
    />

    </FormSection>
    <template #actions="{ submit: submitForm }">
      <v-btn color="primary" :loading="isSubmitting" @click="submitForm">ثبت</v-btn>
    </template>
  </AppForm>
</template>
```

Rules for every form:

1. **One explicit component per field.** Do not generate fields from config arrays with `v-for` to save lines; explicit markup is easier to review, style and make accessible.
2. **Rules come from `rules.*`.** Never inline message strings. Need a new message? Add a key to `src/forms/messages.ts` and use `rules.pattern(regex, 'thatKey')` or a new rule in `rules.ts` with a test.
3. **`required()` is the only rule that rejects empty values.** Every other rule passes for empty input, so optional fields simply omit `required()`.
4. **Bind backend errors** with `:error-messages="errorsFor('<field>')"` and clear them on edit with `@update:model-value="clearServerError('<field>')"`. The field name must match the backend's field identifier.
5. **Submit through `submit()`**, never by calling the API directly from the button. It validates, prevents double submits, maps 400/422 responses and re-throws any other error unchanged for normal error handling.
6. Submit through `AppForm`'s `submit` event or its actions slot; each `FormSection` handles Enter.
7. Do not change `validateOn` per field unless there is a documented reason (e.g. an async uniqueness check).

## Available rules

`required()`, `minLength(n)`, `maxLength(n)`, `length(n)`, `digits()`, `numeric()`, `min(n)`, `max(n)`, `email()`, `pattern(regex, messageKey?)`, `nationalCode('Real' | 'Legal')`.

Persian (۰-۹) and Arabic-Indic (٠-٩) digits are accepted wherever digits are expected. Thousands separators are accepted by `numeric`, `min` and `max`.

## Custom and UI Kit inputs

| Input | How it participates |
| --- | --- |
| Vuetify inputs (`v-text-field`, `v-select`, `v-autocomplete`, `v-textarea`, `v-checkbox`, …) | Natively: pass `rules` / `error-messages`. |
| UI Kit `MoneyInput` | `rules` receives formatted display text for compatibility; use `numeric-rules` for numeric values and `error-messages` for server errors. |
| UI Kit `VPriceTextField` | Root element is a `v-text-field`; `rules` and `error-messages` pass through. |
| UI Kit `ShamsiDatePicker` | `rules` / `errorMessages` props (UI Kit 1.11.0); rules receive the ISO model value. |
| Any other custom control | Wrap it in `<v-input :model-value="value" :rules="[…]" :error-messages="…">`; `v-input` registers with the form and renders messages. For non-Vuetify markup, UI Kit `UiField` provides label/`aria-describedby` wiring. |

## Adaptive Form layouts (UI Kit AppForm/FormSection)

In the theme settings, open the Style tab («سبک»), choose a form layout and apply the settings.

Use UI Kit `AppForm` with one `FormSection` per section, including single-section forms. The Theme Customizer
(«چیدمان فرم‌ها») switches between continuous, accordion, tabs and steps; values and validation state are
kept across switches. Fields remain explicit Vue templates with field-level rules (no schema-driven
rendering). The DEV-only reference is `/dev/adaptive-form` (`src/components/sections/showcase/AdaptiveFormShowcase.vue`),
which shows conditional and dependent fields, money and date inputs, reset and submit without a backend call.
In that example `MoneyInput` uses a small typed bridge for `null` because its declared prop type is
`number | undefined` under this project's strict template checking.
`useFormValidation` accepts both the boolean result of `AppForm.validate()` and Vuetify's validation result;
the adaptive form reveals and focuses its first invalid field. For a table-owned dialog, an independent custom form can emit its validated payload through the table `form-submit` event. Pass normal data and error props via `formProps`; the page owns persistence and closes the dialog after success in this parent-owned mode.
The estimated installment appears after entering an amount, term and valid annual rate. An explicit
zero rate uses straight-line repayment.

## Submission lifetime

Each useFormValidation instance acquires its own lock before validation starts. A concurrent submit returns
the busy result without validating or invoking the handler. Invalid inputs, thrown validators, rejected
requests and successful submissions all release the lock. Return the persistence promise from the handler
so the lock covers the full operation. A Vue event does not await its parent listener. For independent
table forms, keep the page's saving guard and pass formSubmitting while persistence is pending.

## Backend validation errors

`extractServerValidationErrors` (`src/forms/serverErrors.ts`) recognises the common payload shapes (`fieldErrors`, `errors`, `violations`, field maps, `message`/`detail`/`title`). The backend contract is not formally specified yet; when it is, adjust that single function. Forms do not change.

Pass the input names via `useFormValidation({ knownFields: ['name', 'code'] })` and render both
field messages and formErrors. Without knownFields the existing unrestricted mapping is retained.
For a page-owned request use `resolveServerValidationErrors(details, knownFields)`. The optional third
argument maps DTO paths before filtering. The shared extractor checks message length and control
characters with readResponseMessage. Recognized fields retain their messages. An unknown key, even
alongside a known key, also produces a form summary using the accepted backend message or the Persian
serverRejected fallback. Do not render unknown field names as labels.

## Testing

`src/forms/useFormValidation.spec.ts` shows how to mount a real `v-form` with `v-text-field`s in Vitest and assert error state (`.v-input--error`), messages, focus and backend mapping. New rules need a case in `src/forms/rules.spec.ts`.

## Table-managed submissions

Use tableSubmit(write, visibleFieldNames, failureMessage) from @/forms as submitHandler. The async write receives unknown input, validates the service DTO and resolves true only on confirmed success. A rejected request is normalized with the existing error layer. Cancellation is silent. Unknown validation fields produce a summary alongside any recognized field errors.

The custom form accepts modelValue, loading, fieldErrors and formError and emits update:modelValue and submit. Keep AppForm validation in the form. Do not add a second useFormValidation submit lock, formOwnsSubmit, a second POST listener or a manual GET. See CollateralGroupForm and useCollateralTable.

The write function can also accept a second argument with action and the captured edit key. Use the key from the context for edit identity, including numeric zero. A direct invocation without a context defaults to create.

## Immutable model fields

Use useFormFields with defineModel when a form edits several properties of one object. Register each field once in setup. The setter replaces the model, preserves sibling fields including IDs, and clears only that input's displayed server error. A new fieldErrors object from the parent replaces the error map. The original model and error map remain unchanged. The second argument is optional.

~~~ts
import { useFormFields } from '@/forms'
import type { ServerFieldErrors } from '@/forms'

const props = defineProps<{ fieldErrors: ServerFieldErrors }>()
const model = defineModel<{ title?: string }>({ required: true })
const { field, errors } = useFormFields(model, () => props.fieldErrors)
const title = field('title')
~~~

~~~vue
<v-text-field v-model="title" :error-messages="errors.title" />
~~~

Validation and normalization stay in the form. See CollateralGroupForm for Persian digits and ExampleEditor for an editor without server errors. Use a single replacement when changing several properties programmatically in one event.

### خطای فیلد در فرم اختصاصی جدول

در فرم اختصاصی مانند ExampleEditor.vue، ورودی اختیاری fieldErrors را در defineProps تعریف کنید و منبع آن را به useFormFields بدهید. برای عنوان، خطای همان فیلد اولویت دارد و در نبود آن formError نمایش داده می‌شود. در فرم وثیقه خطای عمومی مستقل از دو فیلد است. تغییر ورودی فقط خطای همان فیلد را از نسخهٔ محلی پاک می‌کند. در مرورگر، پیام در حال خروج Vuetify ممکن است تا پایان انیمیشن هنوز در DOM باشد. پایان انیمیشن و باقی ماندن خطای فیلد دوم را بررسی کنید. تست‌ها در CollateralGroupForm.spec.ts و TableExamples.spec.ts ورودی واقعی و پاسخ جدید سرور را پوشش می‌دهند.

### انتخاب و جست‌وجو

مدل LookupField یک ردیف یا null است. نوع ردیف را روی مدل والد تعریف کنید تا رویدادهای change و update:modelValue همان نوع را داشته باشند. دادهٔ انتخابی جدول باید با مدل سرویس صفحه سازگار باشد. این تایپ جای اعتبارسنجی پاسخ سرویس را نمی‌گیرد. انصراف و تغییر آدرس، انتخاب موقت را کنار می‌گذارند. پاک کردن فیلد مقدار null می‌فرستد و شناسهٔ صفر یک انتخاب معتبر است.

در useCriteriaBuilder ورودی‌های پویای فیلتر از نوع unknown هستند. برای تبدیل مقادیر اختصاصی ابتدا نوع را بررسی کنید. عملگرهای in و notIn آرایه را با ویرگول ترکیب می‌کنند. مقدار صفر و false در فیلتر باقی می‌مانند. ساخت بازهٔ تاریخ از handleDateRangeFields استفاده می‌کند و بازه‌های یک‌طرفه با زمان صفر را نیز می‌پذیرد.

## فرم‌های AtlasTable

برای هر فرم اختصاصی یک AppForm و برای هر بخش یک FormSection بسازید. فرم دیگری دور آن‌ها قرار ندهید. عنوان بخش تکی در دیالوگ به‌صورت بصری پنهان می‌شود و برای صفحه‌خوان باقی می‌ماند. فرم چندبخشی همچنان از تنظیمات پیوسته، آکاردئونی، تب و مرحله‌ای پیروی می‌کند.

- در ایجاد و ویرایش، بعد از اعتبارسنجی submit را ارسال کنید. برای ثبت پیش‌فرض مدل را هم به‌روز نگه دارید. در حالت submitHandler همان دادهٔ ارسالی فرم به سرویس می‌رسد.
- در فرم فیلتر اختصاصی بعد از اعتبارسنجی، apply را با معیارهای جست‌وجو بفرستید. پاک‌سازی با دکمهٔ مستقل انجام می‌شود. بستن دیالوگ نتیجهٔ جست‌وجوی خودکار قبلی را برنمی‌گرداند.
- فرم مشاهده داده را از modelValue می‌خواند. اشیای تو‌در‌تو را تغییر ندهید.
- در فرم دکمه‌های انصراف و ثبت در بخش عملیات AppForm کنار هم قرار می‌گیرند. دکمهٔ تکراری نسازید. نمونه‌های مرجع CollateralGroupForm.vue و ExampleEditor.vue هستند.

### چیدمان دکمه‌های فرم

در UI Kit 1.14.0، خود AppForm دکمه‌های پایین فرم را در هر چهار حالت وسط‌چین می‌کند. در حالت مرحله‌ای نشانگر مرحله و دکمه‌های قبلی و بعدی هم در همین گروه قرار می‌گیرند. در صفحات باریک هر ردیف جداگانه وسط‌چین می‌شود. در وثیقه و نمونهٔ اطلس نیازی به کلاس اختصاصی نیست.

در اسلات actions دکمه‌ها را مستقیم قرار دهید. اگر از UiFormActions داخل اسلات استفاده می‌کنید، align="center" بدهید. تنظیمات مستقل UiFormActions بیرون از AppForm تغییر نکرده است. تا زمان ارتقای وابستگی، بیلد مبتنی بر نسخهٔ قفل‌شده ظاهر همان نسخه را دارد.

### ظاهر حالت‌های فرم تطبیقی

در UI Kit، فرم پیوسته بخش‌ها را در قاب‌های جدا نشان می‌دهد. در آکاردئون، رنگ سربرگ و جهت فلش وضعیت باز و بسته را مشخص می‌کنند. در حالت زبانه‌ای زیر زبانهٔ انتخاب‌شده خط می‌آید. در فرم مرحله‌ای دور مرحلهٔ جاری حلقه می‌بینید و مراحل قبلی علامت تیک دارند. تیک فقط نشان‌دهندهٔ پیشروی در فرم است. شمارندهٔ قرمز نشانهٔ خطاهای اعتبارسنجی است.

برای بررسی به /components و نمونهٔ «جدول اطلس | چهار فرم مستقل» بروید. در /dev/adaptive-form نیز می‌توانید فرم چندبخشی را با تنظیمات پوسته امتحان کنید. نیازی به بازنویسی استایل‌ها در صفحات نیست. فرم تک‌بخشی وثیقه عنوان و قاب تکراری ندارد.

## ابزارهای مشترک فرم

در صفحات از `@/forms` استفاده کنید. توابع required، min، max و digits جداگانه قابل وارد کردن هستند. برای کد موجود شیء rules همچنان کار می‌کند. قانون کد ملی از کلاس عمومی کیت استفاده می‌کند و متن خطا در برنامه می‌ماند.

useFormFields با تغییر هر فیلد یک مدل جدید می‌سازد، شناسه و مقادیر فیلدهای دیگر را حفظ می‌کند و فقط خطای فیلد ویرایش‌شده را پاک می‌کند. routeFieldErrors فیلدهای مجاز را جدا می‌کند. برنامه پاسخ سرویس، پیام کلی و لغو درخواست را به قرارداد TableSubmitResult تبدیل می‌کند. فهرست کلیدهای مجاز را به tableSubmit بدهید تا مسیرهای فنی در رابط نمایش داده نشوند.

در فرم صفحه، useFormFields را از @/forms بگیرید. پیاده‌سازی مستقیماً از ورودی form-tools کیت می‌آید. متن خطا و نگاشت قرارداد سرویس در فرانت باقی می‌ماند.
