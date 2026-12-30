<script setup lang="ts">
/**
 * DEVELOPMENT ONLY: showcase for UI Kit AppForm/FormSection (route /dev/adaptive-form).
 * Explicit field templates with field-level rules; no backend calls. The layout (continuous, accordion,
 * tabs, steps) comes from the Theme Customizer → «چیدمان فرم‌ها».
 */
import { computed, reactive, ref, watch } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { formatPersianDate } from '@/forms/persianDate';
import PersianDateField from '@/components/common/PersianDateField.vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';

const customizer = useCustomizerStore();
const firstSection = 'customer';
const formRef = ref<InstanceType<typeof AppForm> | null>(null);
const submitted = ref<string | null>(null);

const initialModel = () => ({
  customerType: null as 'real' | 'legal' | null,
  firstName: '',
  lastName: '',
  nationalCode: '',
  birthDate: '',
  companyName: '',
  registrationNumber: '',
  economicCode: '',
  mobile: '',
  email: '',
  province: null as string | null,
  city: null as string | null,
  postalCode: '',
  address: '',
  product: null as string | null,
  amount: null as number | null,
  termMonths: null as number | null,
  interestRate: '' as string | number,
  purpose: '',
  hasGuarantor: false,
  guarantorName: '',
  guarantorNationalCode: '',
  guarantorRelation: null as string | null,
  acceptTerms: false,
  note: ''
});
const model = reactive(initialModel());

const customerTypes = [
  { title: 'حقیقی', value: 'real' },
  { title: 'حقوقی', value: 'legal' }
];
const citiesByProvince: Record<string, string[]> = {
  تهران: ['تهران', 'شهریار', 'اسلامشهر', 'ورامین'],
  اصفهان: ['اصفهان', 'کاشان', 'نجف‌آباد'],
  'خراسان رضوی': ['مشهد', 'نیشابور', 'سبزوار'],
  فارس: ['شیراز', 'مرودشت', 'جهرم'],
  'آذربایجان شرقی': ['تبریز', 'مراغه', 'مرند']
};
const provinces = Object.keys(citiesByProvince);
const cities = computed(() => (model.province ? citiesByProvince[model.province] : []));
watch(
  () => model.province,
  () => (model.city = null)
);
const products = ['تسهیلات مرابحه خرید کالا', 'تسهیلات قرض‌الحسنه ازدواج', 'تسهیلات جعاله تعمیر مسکن', 'تسهیلات سرمایه در گردش'];
const terms = [12, 24, 36, 48, 60];
const relations = ['همسر', 'پدر/مادر', 'فرزند', 'همکار', 'سایر'];

const monthlyInstallment = computed(() => {
  const principal = model.amount ?? 0;
  const months = model.termMonths ?? 0;
  const rate = Number(model.interestRate) / 100 / 12;
  if (!principal || !months || model.interestRate === '' || !Number.isFinite(rate) || rate < 0 || rate > 0.3 / 12) return '';
  const payment = rate > 0 ? (principal * rate) / (1 - Math.pow(1 + rate, -months)) : principal / months;
  return Math.round(payment).toLocaleString('fa-IR');
});

// Field-level rules (Persian messages, defined next to the fields that use them).
const required = (message: string) => (value: unknown) => (value !== null && value !== undefined && String(value).trim() !== '') || message;
const tenDigits = (message: string) => (value: string) => !value || /^\d{10}$/.test(value) || message;
const rules = {
  customerType: [required('نوع مشتری را انتخاب کنید.')],
  firstName: [required('نام الزامی است.')],
  lastName: [required('نام خانوادگی الزامی است.')],
  nationalCode: [required('کد ملی الزامی است.'), tenDigits('کد ملی باید ۱۰ رقم باشد.')],
  birthDate: [required(messages.adaptiveForm.birthDateRequired)],
  companyName: [required('نام شرکت الزامی است.')],
  registrationNumber: [required('شماره ثبت الزامی است.')],
  economicCode: [(value: string) => !value || /^\d{12}$/.test(value) || 'کد اقتصادی باید ۱۲ رقم باشد.'],
  mobile: [required('شماره همراه الزامی است.'), (value: string) => /^09\d{9}$/.test(value) || 'شماره همراه نامعتبر است.'],
  email: [(value: string) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || 'ایمیل نامعتبر است.'],
  province: [required('استان را انتخاب کنید.')],
  city: [required('شهر را انتخاب کنید.')],
  postalCode: [tenDigits('کد پستی باید ۱۰ رقم باشد.')],
  address: [required('نشانی الزامی است.')],
  product: [required('نوع تسهیلات را انتخاب کنید.')],
  amount: [
    (value: number | null) => value !== null || 'مبلغ درخواستی الزامی است.',
    (value: number | null) => value === null || value >= 10_000_000 || 'حداقل مبلغ ۱۰٬۰۰۰٬۰۰۰ ریال است.',
    (value: number | null) => value === null || value <= 10_000_000_000 || 'حداکثر مبلغ ۱۰٬۰۰۰٬۰۰۰٬۰۰۰ ریال است.'
  ],
  termMonths: [required('مدت بازپرداخت را انتخاب کنید.')],
  interestRate: [
    required('نرخ سود الزامی است.'),
    (value: string | number) => (Number(value) >= 0 && Number(value) <= 30) || 'نرخ سود باید بین ۰ و ۳۰ درصد باشد.'
  ],
  guarantorName: [required('نام ضامن الزامی است.')],
  guarantorNationalCode: [required('کد ملی ضامن الزامی است.'), tenDigits('کد ملی باید ۱۰ رقم باشد.')],
  guarantorRelation: [required('نسبت ضامن را انتخاب کنید.')],
  acceptTerms: [(value: boolean) => value || 'پذیرش شرایط الزامی است.']
};

// MoneyInput supports null ("no value", see its emptyValue), but its declared prop type surfaces as
// `number | undefined` under this project's strict template checking. Typed bridge, runtime value stays null.
const amountModel = computed<number | undefined>({
  get: () => model.amount ?? undefined,
  set: (value) => (model.amount = value ?? null)
});
const NO_AMOUNT = null as unknown as number;

function onSubmit() {
  submitted.value = JSON.stringify({ ...model, birthDate: formatPersianDate(model.birthDate) }, null, 2);
}
function reset() {
  Object.assign(model, initialModel());
  submitted.value = null;
  const form = formRef.value;
  form?.resetValidation();
  if (form?.mode === 'stepper') void form.goTo(firstSection);
}
const layoutNames: Record<string, string> = { continuous: 'پیوسته', accordion: 'آکاردئونی', tabs: 'زبانه‌ای', stepper: 'مرحله‌ای' };
</script>

<template>
  <div class="adaptive-form-showcase" data-test="adaptive-form-showcase">
    <v-card class="pa-5 mb-4">
      <h1 class="text-h5 mb-2">نمایش فرم تطبیقی (درخواست تسهیلات)</h1>
      <p class="mb-1">
        چیدمان فعلی: <strong data-test="current-layout">{{ layoutNames[customizer.formPresentation] }}</strong>
      </p>
      <p class="text-medium-emphasis mb-0">{{ messages.adaptiveForm.layoutHelp }} {{ messages.adaptiveForm.demoHelp }}</p>
    </v-card>

    <v-card class="pa-5">
      <AppForm ref="formRef" submit-label="ثبت درخواست" @submit="onSubmit">
        <FormSection :id="firstSection" title="مشخصات مشتری">
          <v-row>
            <v-col cols="12" md="4">
              <v-select
                id="field-customerType"
                v-model="model.customerType"
                label="نوع مشتری"
                :items="customerTypes"
                :rules="rules.customerType"
              />
            </v-col>
          </v-row>
          <v-row v-if="model.customerType === 'real'">
            <v-col cols="12" md="6"
              ><v-text-field id="field-firstName" v-model="model.firstName" label="نام" :rules="rules.firstName"
            /></v-col>
            <v-col cols="12" md="6"
              ><v-text-field id="field-lastName" v-model="model.lastName" label="نام خانوادگی" :rules="rules.lastName"
            /></v-col>
            <v-col cols="12" md="6">
              <v-text-field
                id="field-nationalCode"
                v-model="model.nationalCode"
                label="کد ملی"
                dir="ltr"
                inputmode="numeric"
                maxlength="10"
                :rules="rules.nationalCode"
              />
            </v-col>
            <v-col cols="12" md="6">
              <PersianDateField
                id="field-birthDate"
                v-model="model.birthDate"
                :label="messages.adaptiveForm.birthDate"
                :rules="rules.birthDate"
              />
            </v-col>
          </v-row>
          <v-row v-else-if="model.customerType === 'legal'">
            <v-col cols="12" md="6"
              ><v-text-field id="field-companyName" v-model="model.companyName" label="نام شرکت" :rules="rules.companyName"
            /></v-col>
            <v-col cols="12" md="3">
              <v-text-field
                id="field-registrationNumber"
                v-model="model.registrationNumber"
                label="شماره ثبت"
                dir="ltr"
                :rules="rules.registrationNumber"
              />
            </v-col>
            <v-col cols="12" md="3">
              <v-text-field
                id="field-economicCode"
                v-model="model.economicCode"
                label="کد اقتصادی (اختیاری)"
                dir="ltr"
                maxlength="12"
                :rules="rules.economicCode"
              />
            </v-col>
          </v-row>
        </FormSection>

        <FormSection id="contact" title="اطلاعات تماس">
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field id="field-mobile" v-model="model.mobile" label="شماره همراه" dir="ltr" maxlength="11" :rules="rules.mobile" />
            </v-col>
            <v-col cols="12" md="6"
              ><v-text-field id="field-email" v-model="model.email" label="ایمیل (اختیاری)" dir="ltr" :rules="rules.email"
            /></v-col>
            <v-col cols="12" md="4">
              <v-autocomplete id="field-province" v-model="model.province" label="استان" :items="provinces" :rules="rules.province" />
            </v-col>
            <v-col cols="12" md="4">
              <v-select
                id="field-city"
                v-model="model.city"
                label="شهر"
                :items="cities"
                :disabled="!model.province"
                :hint="model.province ? '' : 'ابتدا استان را انتخاب کنید.'"
                persistent-hint
                :rules="rules.city"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                id="field-postalCode"
                v-model="model.postalCode"
                label="کد پستی (اختیاری)"
                dir="ltr"
                maxlength="10"
                :rules="rules.postalCode"
              />
            </v-col>
            <v-col cols="12"><v-textarea id="field-address" v-model="model.address" label="نشانی" rows="2" :rules="rules.address" /></v-col>
          </v-row>
        </FormSection>

        <FormSection id="request" title="درخواست تسهیلات">
          <v-row>
            <v-col cols="12" md="6">
              <v-autocomplete id="field-product" v-model="model.product" label="نوع تسهیلات" :items="products" :rules="rules.product" />
            </v-col>
            <v-col cols="12" md="6">
              <MoneyInput
                id="field-amount"
                v-model="amountModel"
                label="مبلغ درخواستی (ریال)"
                :empty-value="NO_AMOUNT"
                :numeric-rules="rules.amount"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-select
                id="field-termMonths"
                v-model="model.termMonths"
                label="مدت بازپرداخت (ماه)"
                :items="terms"
                :rules="rules.termMonths"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                id="field-interestRate"
                v-model="model.interestRate"
                label="نرخ سود سالانه (درصد)"
                type="number"
                dir="ltr"
                :rules="rules.interestRate"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                id="field-installment"
                :model-value="monthlyInstallment"
                label="قسط ماهانه تقریبی (ریال)"
                readonly
                hint="بر اساس مبلغ، مدت و نرخ محاسبه می‌شود."
                persistent-hint
              />
            </v-col>
            <v-col cols="12"><v-textarea id="field-purpose" v-model="model.purpose" label="هدف از دریافت (اختیاری)" rows="2" /></v-col>
          </v-row>
        </FormSection>

        <FormSection id="guarantor" title="ضامن">
          <v-switch id="field-hasGuarantor" v-model="model.hasGuarantor" label="ضامن معرفی می‌شود" color="primary" inset />
          <v-row v-if="model.hasGuarantor">
            <v-col cols="12" md="5"
              ><v-text-field
                id="field-guarantorName"
                v-model="model.guarantorName"
                label="نام و نام خانوادگی ضامن"
                :rules="rules.guarantorName"
            /></v-col>
            <v-col cols="12" md="4">
              <v-text-field
                id="field-guarantorNationalCode"
                v-model="model.guarantorNationalCode"
                label="کد ملی ضامن"
                dir="ltr"
                maxlength="10"
                :rules="rules.guarantorNationalCode"
              />
            </v-col>
            <v-col cols="12" md="3">
              <v-select
                id="field-guarantorRelation"
                v-model="model.guarantorRelation"
                label="نسبت"
                :items="relations"
                :rules="rules.guarantorRelation"
              />
            </v-col>
          </v-row>
        </FormSection>

        <FormSection id="confirm" title="تأیید و ارسال">
          <v-textarea id="field-note" v-model="model.note" label="توضیحات (اختیاری)" rows="2" />
          <v-checkbox
            id="field-acceptTerms"
            v-model="model.acceptTerms"
            label="شرایط و ضوابط بانک را می‌پذیرم."
            :rules="rules.acceptTerms"
          />
        </FormSection>

        <template #actions="{ submit, canSubmit, loading }">
          <v-btn variant="tonal" data-test="form-reset" :disabled="loading" @click="reset">بازنشانی فرم</v-btn>
          <v-btn v-if="canSubmit" color="primary" data-test="app-form-submit" @click="submit">ثبت درخواست</v-btn>
        </template>
      </AppForm>
    </v-card>

    <v-alert v-if="submitted" type="success" variant="tonal" class="mt-4" data-test="form-submitted">
      فرم معتبر است و (بدون ارسال به سرور) ثبت شد.
      <pre class="adaptive-form-showcase__json" dir="ltr">{{ submitted }}</pre>
    </v-alert>
  </div>
</template>

<style scoped src="@/components/sections/showcase/AdaptiveFormShowcase.css"></style>
