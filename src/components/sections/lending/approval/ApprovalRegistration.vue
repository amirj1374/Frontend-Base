<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import PersianDateField from '@/components/common/PersianDateField.vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';
import { useFormValidation } from '@/forms';
import { amountRule, decimal, digits, required } from '@/forms/facility';
import { asNumber, type Account, type Customer, type ProductSelection } from '@/services/modules/approval';
import ApprovalGoods from './ApprovalGoods.vue';
import ApprovalCredit from './ApprovalCredit.vue';
import { emptyPayesh } from '@/services/modules/approvalCredit';
import { emptyGoods } from '@/services/modules/approvalGoods';
import { currentBusinessDay, isMurabaha } from '@/services/modules/facility';
import {
  emptyRequest,
  prepareApproval,
  registerApproval,
  type PreparedApproval,
  parameterClient,
  subjectsUrl,
  modelsUrl
} from '@/services/modules/approvalRegistration';
import LookupField from '@/components/common/LookupField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import CustomerLookup from './CustomerLookup.vue';
import ContractFacilitySelector from './ContractFacilitySelector.vue';
import CustomerAccountSelector from './CustomerAccountSelector.vue';
import ApprovalReview from './ApprovalReview.vue';

const emit = defineEmits<{ busy: [boolean]; registered: [string] }>();
const m = messages.registration;
const customizer = useCustomizerStore();
const customer = ref<Customer | null>(null),
  product = ref<ProductSelection | null>(null),
  account = ref<Account | null>(null);
const draft = ref(emptyRequest());
const review = ref<PreparedApproval>();
const error = ref(''),
  dateFailed = ref(false),
  calculating = ref(false),
  uncertain = ref(false);
const controller = new AbortController();
onBeforeUnmount(() => controller.abort());
const { formRef, isSubmitting, submit, formErrors, errorsFor, clearServerError, resetValidation } = useFormValidation({
  knownFields: Object.keys(draft.value).filter((k) => !['interest', 'subject', 'goods'].includes(k))
});
const busy = computed(() => isSubmitting.value || calculating.value);
watch(busy, (v) => emit('busy', v), { flush: 'sync' });
const lookupHeaders = [
  { key: 'code', title: m.code, sortable: false },
  { key: 'description', title: m.name, sortable: false }
];
const subjects = computed(() => (product.value ? parameterClient(product.value, 'subject') : undefined));
const models = computed(() => (product.value ? parameterClient(product.value, 'interest') : undefined));
const positive = (v: unknown) => !!asNumber(v) || m.positive;
const amountRules = (key: 'requestAmount' | 'approvalAmount') => [
  required,
  () => amountRule(draft.value[key]),
  () => positive(draft.value[key])
];
const rateRule = (v: unknown) => /^\d+(\.\d+)?$/.test(digits(v)) || messages.lending.number;
const decisionKeys = ['approvalNumber', 'approvalTypeId', 'decisionRefId', 'committeeResultTypeId', 'validityGracePeriod'] as const;
const reportKeys = ['sectionTypeId', 'goalId', 'cityCode', 'subActivityId', 'ghTypeId', 'usingTypeId'] as const;
const periodKeys = ['year', 'month', 'day'] as const;
function server(key: string) {
  return { 'error-messages': errorsFor(key), 'onUpdate:modelValue': () => clearServerError(key) };
}
async function defaults() {
  dateFailed.value = false;
  try {
    const day = (await currentBusinessDay()).toISOString().slice(0, 10);
    draft.value.requestDate ||= day;
    draft.value.approvalDate ||= day;
  } catch {
    dateFailed.value = true;
  }
}
void defaults();
watch(product, () => {
  const d = draft.value;
  d.subject = d.interest = null;
  d.goods = emptyGoods();
  d.payesh = emptyPayesh();
  d.approvalAmount = undefined;
  d.interestRate = '';
  d.year = d.month = d.day = '';
});
watch(
  () => draft.value.isCreatedInEffectedDate,
  (enabled) => {
    draft.value.loanCreationEffectedDate = enabled ? draft.value.requestDate : '';
  }
);
watch(customer, (value, old) => {
  if (!old || value?.externalRef === old.externalRef) return;
  const { requestDate, approvalDate } = draft.value;
  draft.value = { ...emptyRequest(), requestDate, approvalDate };
  product.value = null;
  account.value = null;
  resetValidation();
});
let revision = 0;
watch(
  [customer, product, account, draft],
  () => {
    revision++;
    review.value = undefined;
    error.value = '';
  },
  { deep: true, flush: 'sync' }
);
async function calculate() {
  if (busy.value || review.value || uncertain.value) return;
  error.value = '';
  if (!customer.value || !account.value || !product.value) {
    error.value = m.selection;
    return;
  }
  const d = draft.value;
  if (!d.subject || !d.interest || !periodKeys.some((k) => asNumber(d[k]))) {
    error.value = m.missingTerms;
    return;
  }
  const version = revision;
  calculating.value = true;
  try {
    const payload = await prepareApproval(
      d,
      { customer: customer.value, product: product.value, account: account.value },
      controller.signal
    );
    if (version === revision && !controller.signal.aborted) review.value = payload;
  } catch (e) {
    if (version === revision)
      error.value =
        e instanceof Error &&
        [
          m.invalid,
          m.limit,
          m.unsupported,
          m.goodsRequired,
          m.goodsMismatch,
          messages.inquiry.invalidGrade,
          messages.inquiry.invalidPayesh
        ].includes(e.message)
          ? e.message
          : m.calculation;
  } finally {
    calculating.value = false;
  }
}
async function save() {
  const payload = review.value;
  if (!payload || busy.value || uncertain.value) return;
  try {
    const result = await submit(() => {
      if (review.value !== payload || controller.signal.aborted) throw Error(m.invalid);
      return registerApproval(payload);
    });
    if (result.ok) emit('registered', result.value);
    else if (result.reason === 'server-validation') error.value = m.invalid;
  } catch {
    uncertain.value = true;
  } finally {
    review.value = undefined;
  }
}
</script>
<template>
  <FormNotice type="info">{{ m.scope }}</FormNotice>
  <FormNotice v-if="dateFailed" type="error" retryable @retry="defaults">{{ messages.approval.fetchFailed }}</FormNotice>
  <AppForm ref="formRef" :loading="busy" :submit-label="m.review" :hide-actions="uncertain" @submit="calculate">
    <FormSection id="customer" :title="messages.approval.customer">
      <CustomerLookup v-model="customer" />
    </FormSection>
    <FormSection id="product" :title="messages.approval.product">
      <ContractFacilitySelector v-model="product" />
      <v-row dense>
        <v-col cols="12" md="5"><v-text-field readonly :label="messages.lending.currency" :model-value="product?.currencyCode" /></v-col>
        <v-col cols="12" md="7"><CustomerAccountSelector v-model="account" :customer-id="customer?.id" :product="product" /></v-col>
      </v-row>
    </FormSection>
    <FormSection id="request" :title="m.request">
      <FormNotice type="info">{{ m.refs }}</FormNotice>
      <v-row dense>
        <v-col cols="12" md="4"
          ><v-text-field
            v-model="draft.requestNumber"
            :label="m.requestNumber"
            inputmode="numeric"
            :rules="[required, positive]"
            v-bind="server('requestNumber')"
        /></v-col>
        <v-col cols="12" md="4"
          ><PersianDateField
            :model-value="draft.requestDate || undefined"
            :label="m.requestDate"
            :rules="[required]"
            v-bind="server('requestDate')"
            @update:model-value="draft.requestDate = typeof $event === 'string' ? $event : ''"
        /></v-col>
        <v-col cols="12" md="4"
          ><v-text-field
            v-model="draft.requestId"
            :label="m.requestId"
            inputmode="numeric"
            :rules="[required, positive]"
            v-bind="server('requestId')"
        /></v-col>
        <v-col cols="12" md="6"
          ><MoneyInput
            v-model="draft.requestAmount"
            :variant="customizer.textFieldVariant"
            :label="m.requestAmount"
            :rules="amountRules('requestAmount')"
            v-bind="server('requestAmount')"
        /></v-col>
        <v-col cols="12" md="6"
          ><v-text-field
            v-model="draft.numberOfDaysInYear"
            inputmode="numeric"
            :label="m.numberOfDaysInYear"
            :rules="[required, positive]"
            v-bind="server('numberOfDaysInYear')"
        /></v-col>
        <v-col cols="12" md="6"
          ><v-checkbox v-model="draft.isCreatedInEffectedDate" :label="m.effective" v-bind="server('isCreatedInEffectedDate')"
        /></v-col>
        <v-col v-if="draft.isCreatedInEffectedDate" cols="12" md="6"
          ><PersianDateField
            :model-value="draft.loanCreationEffectedDate || undefined"
            :label="m.loanCreationEffectedDate"
            :rules="[required]"
            v-bind="server('loanCreationEffectedDate')"
            @update:model-value="draft.loanCreationEffectedDate = typeof $event === 'string' ? $event : ''"
        /></v-col>
        <v-col cols="12"
          ><v-textarea v-model="draft.description" :label="m.description" rows="2" auto-grow v-bind="server('description')"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection id="approval" :title="m.decision">
      <v-row dense>
        <v-col v-for="k in decisionKeys" :key="k" cols="12" md="4"
          ><v-text-field v-model="draft[k]" :label="m[k]" inputmode="numeric" :rules="[required, positive]" v-bind="server(k)"
        /></v-col>
        <v-col cols="12" md="4"
          ><PersianDateField
            :model-value="draft.approvalDate || undefined"
            :label="m.approvalDate"
            :rules="[required]"
            v-bind="server('approvalDate')"
            @update:model-value="draft.approvalDate = typeof $event === 'string' ? $event : ''"
        /></v-col>
        <v-col cols="12"
          ><v-textarea v-model="draft.approvalDesc" :label="m.approvalDesc" rows="2" auto-grow v-bind="server('approvalDesc')"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection id="credit" :title="messages.inquiry.credit">
      <ApprovalCredit v-model:credit="draft.credit" v-model:payesh="draft.payesh" :customer-id="customer?.id" :product="product" />
    </FormSection>
    <FormSection id="terms" :title="m.terms">
      <v-row dense>
        <v-col cols="12" md="6"
          ><LookupField
            v-model="draft.subject"
            :api-url="subjectsUrl"
            :client="subjects"
            :disabled="!subjects"
            :label="m.subject"
            :title="m.subject"
            :header="lookupHeaders"
            display-field="description"
            browse-only
        /></v-col>
        <v-col cols="12" md="6"
          ><LookupField
            v-model="draft.interest"
            :api-url="modelsUrl"
            :client="models"
            :disabled="!models"
            :label="m.interest"
            :title="m.interest"
            :header="lookupHeaders"
            display-field="description"
            unique-key="code"
            browse-only
        /></v-col>
        <v-col cols="12" md="6"
          ><MoneyInput
            v-model="draft.approvalAmount"
            :variant="customizer.textFieldVariant"
            :label="m.approvalAmount"
            :rules="amountRules('approvalAmount')"
            v-bind="server('approvalAmount')"
        /></v-col>
        <v-col cols="12" md="6"
          ><v-text-field
            v-model="draft.interestRate"
            :label="m.interestRate"
            inputmode="decimal"
            :rules="[required, rateRule]"
            v-bind="server('interestRate')"
        /></v-col>
        <v-col v-for="k in periodKeys" :key="k" cols="12" sm="4"
          ><v-text-field v-model="draft[k]" :label="m[k]" inputmode="numeric" :rules="[decimal(0, 2147483647)]" v-bind="server(k)"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection v-if="isMurabaha(product?.contractCode)" id="goods" :title="m.goods">
      <ApprovalGoods v-model="draft.goods" :amount="draft.approvalAmount" />
    </FormSection>
    <FormSection id="form281" :title="m.report">
      <v-row dense>
        <v-col v-for="k in reportKeys" :key="k" cols="12" md="4">
          <v-text-field
            v-model="draft[k]"
            :label="m[k]"
            inputmode="numeric"
            :rules="k === 'ghTypeId' || k === 'usingTypeId' ? [(v: unknown) => !v || positive(v)] : [required, positive]"
            v-bind="server(k)"
          />
        </v-col>
        <v-col v-for="k in ['sectionTypeDesc', 'goalDesc'] as const" :key="k" cols="12" md="6"
          ><v-text-field v-model="draft[k]" :label="m[k]" v-bind="server(k)"
        /></v-col>
      </v-row>
    </FormSection>
  </AppForm>
  <FormNotice v-if="error || uncertain" type="error">{{ uncertain ? messages.lending.failed : error }}</FormNotice>
  <FormNotice v-for="msg in formErrors" :key="msg" type="error">{{ msg }}</FormNotice>
  <ApprovalReview
    v-if="review && customer && product"
    :payload="review"
    :customer="customer"
    :product="product"
    :saving="isSubmitting"
    @back="review = undefined"
    @confirm="save"
  />
</template>
