<script setup lang="ts">
import FormNotice from '@/components/common/FormNotice.vue';
import { computed, ref } from 'vue';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useFormValidation, rules } from '@/forms';
import { amountRule, decimal, digits, required } from '@/forms/facility';
import {
  catalog,
  productsForContract,
  financialYear,
  readBasicInfo,
  saveBasicInfo,
  factoringCode,
  type BasicInfo,
  type ProductRow,
  type FactoringTerms
} from '@/services/modules/facility';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { messages } from '@/messages';
const customizer = useCustomizerStore();
const m = messages.lending;
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
const creditFields = [
  ['customerCreditLimitForMOI', m.moi],
  ['customerCreditLimitForPBO', m.pbo]
] as const;
const feeFields = [
  ['commissionRateForProductSupplying', m.goods],
  ['commissionRateForServiceSupplying', m.services]
] as const;
const { formRef, isSubmitting, submit, formErrors, errorsFor, clearServerError, resetValidation } = useFormValidation({
  knownFields: ['facilityCode', 'annualLimitAmount', 'suspensionPeriodMonths', ...[...creditFields, ...feeFields].map(([key]) => key)]
});
const choices = ref<ProductRow[]>([]),
  contract = ref(''),
  year = ref<number>(),
  code = ref<string>(),
  loading = ref(false),
  ready = ref(false),
  success = ref(false),
  error = ref('');
const amount = ref<number | null>(null),
  months = ref(''),
  id = ref<number>();
const terms = ref<Partial<Record<keyof FactoringTerms, string | number>>>({});
async function init() {
  loading.value = true;
  error.value = '';
  try {
    const [rows, businessYear] = await Promise.all([catalog(), financialYear()]);
    const selected = rows.find((c) => c.code === factoringCode);
    if (!selected) throw Error(m.notFound);
    contract.value = selected.description;
    year.value = businessYear;
    choices.value = await productsForContract(selected);
    if (!choices.value.length) error.value = m.notFound;
  } catch {
    error.value = m.loadFailed;
  } finally {
    loading.value = false;
  }
}
function clear() {
  resetValidation();
  error.value = '';
  ready.value = false;
  id.value = undefined;
  amount.value = null;
  months.value = '';
  terms.value = {};
}
async function select(value: string | null) {
  if (loading.value || isSubmitting.value) return;
  clear();
  success.value = false;
  code.value = value ?? undefined;
  if (!value) return;
  loading.value = true;
  try {
    const info = await readBasicInfo(value);
    if (info) {
      id.value = info.id;
      amount.value = info.annualLimitAmount;
      months.value = String(info.suspensionPeriodMonths ?? '');
      terms.value = { ...info.factoringFacilityBasicInfoDTO };
    }
    ready.value = true;
  } catch (reason) {
    error.value = reason instanceof Error && reason.message === m.invalid ? m.invalid : m.loadFailed;
  } finally {
    loading.value = false;
  }
}
async function save() {
  if (!ready.value || !code.value || !year.value || loading.value || isSubmitting.value) return;
  error.value = '';
  try {
    const result = await submit(async () => {
      const t = terms.value;
      const dto: BasicInfo = {
        id: id.value,
        year: year.value!,
        contractCode: factoringCode,
        facilityCode: code.value!,
        annualLimitAmount: amount.value!,
        suspensionPeriodMonths: Number(digits(months.value)),
        factoringFacilityBasicInfoDTO: {
          customerCreditLimitForMOI: Number(digits(t.customerCreditLimitForMOI)),
          customerCreditLimitForPBO: Number(digits(t.customerCreditLimitForPBO)),
          commissionRateForProductSupplying: Number(digits(t.commissionRateForProductSupplying)),
          commissionRateForServiceSupplying: Number(digits(t.commissionRateForServiceSupplying))
        }
      };
      await saveBasicInfo(dto);
    });
    if (result.ok) {
      clear();
      code.value = undefined;
      success.value = true;
    }
  } catch {
    error.value = m.failed;
  }
}
void init();
</script>
<template>
  <BaseBreadcrumb :title="m.basic" :breadcrumbs="breadcrumbs" />
  <FormNotice v-if="success" type="success">{{ m.success }}</FormNotice>
  <FormNotice v-if="error" type="error" :retryable="!ready" :loading="loading" @retry="code ? select(code) : init()">{{
    error
  }}</FormNotice>
  <FormNotice v-if="formErrors.length" type="error">
    <div v-for="e in formErrors" :key="e">{{ e }}</div>
  </FormNotice>
  <AppForm ref="formRef" :loading="isSubmitting || loading" :submit-label="m.save" @submit="save">
    <FormSection id="selection" :title="m.select">
      <v-row dense>
        <v-col cols="12" md="6"><v-text-field :label="m.contract" :model-value="contract" readonly /></v-col>
        <v-col cols="12" md="6"
          ><v-autocomplete
            :label="m.facility"
            :items="choices"
            :item-title="(row: ProductRow) => row.facilityCode + ' — ' + row.title"
            item-value="facilityCode"
            :model-value="code"
            :loading="loading"
            :disabled="loading || isSubmitting"
            clearable
            :rules="[required]"
            :error-messages="errorsFor('facilityCode')"
            @update:model-value="select"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection id="acceptance" :title="m.annual">
      <v-row dense>
        <v-col cols="12" md="5"
          ><MoneyInput
            :variant="customizer.textFieldVariant"
            :model-value="amount ?? undefined"
            :disabled="!ready || isSubmitting"
            :label="m.amount"
            :rules="[required, amountRule]"
            :error-messages="errorsFor('annualLimitAmount')"
            @update:model-value="
              amount = $event;
              clearServerError('annualLimitAmount');
            "
        /></v-col>
        <v-col cols="12" md="3"><v-text-field :model-value="year" :label="m.year" readonly /></v-col>
        <v-col cols="12" md="4"
          ><v-text-field
            v-model="months"
            :label="m.months"
            :disabled="!ready || isSubmitting"
            inputmode="numeric"
            :rules="[required, rules.digits(), decimal(0)]"
            :error-messages="errorsFor('suspensionPeriodMonths')"
            @update:model-value="clearServerError('suspensionPeriodMonths')"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection
      v-for="section in [
        { id: 'credit', title: m.limits, fields: creditFields, places: 2 },
        { id: 'fees', title: m.fees, fields: feeFields, places: 4 }
      ]"
      :id="section.id"
      :key="section.id"
      :title="section.title"
    >
      <v-row
        ><v-col v-for="[field, label] in section.fields" :key="field" cols="12" md="6">
          <v-text-field
            v-model="terms[field]"
            :label="label"
            :disabled="!ready || isSubmitting"
            inputmode="decimal"
            :rules="[required, decimal(section.places, 100)]"
            :error-messages="errorsFor(field)"
            @update:model-value="clearServerError(field)"
          /> </v-col
      ></v-row>
    </FormSection>
  </AppForm>
</template>
