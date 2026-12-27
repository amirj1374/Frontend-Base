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
the adaptive form reveals and focuses its first invalid field. For a table-owned dialog, an independent custom form can emit its validated payload through the table `form-submit` event. Pass normal data and error props via `formProps`; the page owns persistence and closes the dialog after success, as in `CollateralGroupForm`.
The estimated installment appears after entering an amount, term and valid annual rate. An explicit
zero rate uses straight-line repayment.

## Backend validation errors

`extractServerValidationErrors` (`src/forms/serverErrors.ts`) recognises the common payload shapes (`fieldErrors`, `errors`, `violations`, field maps, `message`/`detail`/`title`). The backend contract is not formally specified yet; when it is, adjust that single function. Forms do not change.

## Testing

`src/forms/useFormValidation.spec.ts` shows how to mount a real `v-form` with `v-text-field`s in Vitest and assert error state (`.v-input--error`), messages, focus and backend mapping. New rules need a case in `src/forms/rules.spec.ts`.
