<script setup lang="ts">
import LookupField from '@/components/common/LookupField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import { ref, computed, nextTick } from 'vue';
import { mdiPlus } from '@mdi/js';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import PersianDateField from '@/components/common/PersianDateField.vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { rules, useFormFields, type ServerFieldErrors } from '@/forms';
import { required, decimal, amountRule } from '@/forms/facility';
import { messages } from '@/messages';
import {
  lendingCollateralUrl,
  profilesUrl,
  type FinancialProfile,
  isMurabaha,
  factoringCode,
  type Facility,
  type ProductContract
} from '@/services/modules/facility';
import { useFacilityOptions } from './useFacilityOptions';
import { validateNewFacility, isRialProduct, ranges, maximum, toFacility, factoringFields } from './facilityModel';
const props = defineProps<{
  facility: Facility;
  saving?: boolean;
  formError?: string;
  fieldErrors?: ServerFieldErrors;
  contracts: ProductContract[];
  mode: 'create' | 'edit' | 'view';
}>();
const emit = defineEmits<{ submit: [Facility] }>();
const customizer = useCustomizerStore();
const m = messages.lending;
const view = props.mode === 'view',
  edit = props.mode === 'edit';
const form = ref<Facility>(JSON.parse(JSON.stringify(props.facility)));
for (const key of ['startDate', 'endDate'] as const) if (form.value[key]) form.value[key] = form.value[key]?.slice(0, 10);
const { field, errors } = useFormFields(form, () => props.fieldErrors);
const productTitle = field('title'),
  connectedAccounts = field('connectedAccountTypeIdList'),
  contractTypes = field('contractFormTypeIdList'),
  profileId = field('financialProfileId');
const profileTitle = ref('');
const profile = computed<FinancialProfile | null>({
  get: () =>
    profileId.value
      ? {
          id: profileId.value,
          title: profileTitle.value || String(form.value.financialProfileTitle || m.financialCode + ' ' + profileId.value)
        }
      : null,
  set: (value) => {
    profileId.value = value?.id;
    profileTitle.value = value?.title ?? '';
  }
});
const collateralHeaders = [
  { key: 'collateralTypeCode', title: messages.collateral.code, sortable: false },
  { key: 'description', title: m.collateral, sortable: false }
];
const profileHeaders = [
  { key: 'code', title: m.financialCode, sortable: false },
  { key: 'title', title: m.profile, sortable: false }
];
const creating = !view && !edit;
const rial = computed(() => creating && isRialProduct(form.value));
const murabaha = computed(() => creating && isMurabaha(form.value.contractCode));
const positive = (v: unknown) => Number(v) > 0 || m.positive;
const positiveId = (v: unknown) => (Number.isSafeInteger(v) && Number(v) > 0) || m.positive;
const factors = [
  ['fieldBankShareInterestPercent', m.bankShare],
  ['notReceiptCommission', m.uncollected],
  ['discountFactorRate', m.discountRate]
] as const;
const { lookups, resolve, accounts, forms, systems, failed, loading } = useFacilityOptions(props.facility);
const error = ref('');
const locked = computed(() => view || loading.value || props.saving);

async function selectContract(code: string) {
  const c = props.contracts.find((row) => row.code === code);
  if (!c || loading.value) return;
  error.value = '';
  if (!edit && !view && form.value.contractCode !== code) {
    if (form.value.contractCode && !window.confirm(m.confirmClose)) return;
    profileTitle.value = '';
    form.value = {
      fundsFlag: false,
      instalmentFlag: isMurabaha(c.code),
      contractCode: c.code,
      contractDescription: c.description,
      title: form.value.title,
      startDate: form.value.startDate,
      endDate: form.value.endDate
    };
  }
  try {
    const id = await resolve(c);
    if (id) form.value.contractId = id;
  } catch {
    error.value = m.loadFailed;
  }
}
if (props.facility.contractCode) void selectContract(props.facility.contractCode);
const flags = [
  ['leasingFlag', m.leasing],
  ['fundsFlag', m.funds],
  ['connectedAccountFlag', m.connected],
  ['instalmentFlag', m.instalment],
  ['creditCardFlag', m.credit],
  ['welfareCardFlag', m.welfare],
  ['activeFlag', m.active]
] as const;
const special = ['instalmentFlag', 'creditCardFlag', 'welfareCardFlag'];
const baseFields = [
  ['currencyCode', 'currency', m.currency],
  ['subLedgerId', 'ledger', m.ledger],
  ['economicSectionId', 'activity', m.activity],
  ['regionId', 'region', m.region]
] as const;
const parameterFields = [
  ['penaltyCalculationBaseId', 'penalty', m.penalty],
  ['loanInterestModelId', 'model', m.interestModel],
  ['commissionCalculationMethodId', 'commission', m.commissionMethod],
  ['commissionReceiptMethodId', 'receipt', m.receipt]
] as const;
const mandatory = [required];
const factoring = computed(() => form.value.contractCode === factoringCode);
const displayedRanges = computed(() => ranges.filter((range) => !factoring.value || range.keys[0] !== 'durationMin'));
function server(key: string) {
  return { 'error-messages': errors.value[key] };
}
function changeLookup(key: string, value: unknown) {
  const prefix = key.slice(0, -2);
  if (key.endsWith('Id') && value !== form.value[key]) {
    delete form.value[prefix + 'Description'];
    delete form.value[prefix + 'Code'];
  }
  form.value[key] = value;
}
// Keep field validation attached to its row even when a new row is inserted first.
const rowKeys = new WeakMap<object, symbol>();
function collateralKey(row: object) {
  const key = rowKeys.get(row) ?? Symbol();
  rowKeys.set(row, key);
  return key;
}
const collateralRows = ref<HTMLElement>();
const addedKey = ref<symbol>();
async function addCollateral() {
  if (locked.value) return;
  const list = (form.value.collateralTypeAllocatedList ??= []);
  list.unshift({ collateralType: { id: null } });
  addedKey.value = collateralKey(form.value.collateralTypeAllocatedList![0]);
  await nextTick();
  const row = collateralRows.value?.querySelector<HTMLElement>('[data-new-collateral]');
  row?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  row?.querySelector('input')?.focus({ preventScroll: true });
}
function save() {
  if (locked.value) return;
  try {
    const dto = toFacility(form.value, props.facility);
    if (creating) validateNewFacility(dto);
    emit('submit', dto);
  } catch {
    error.value = m.invalid;
  }
}
</script>
<template>
  <div>
    <v-chip v-if="facility.facilityCode" class="mb-3">{{ m.code }} {{ facility.facilityCode }}</v-chip>
    <v-chip v-if="facility.facilityVersion != null" class="ms-2 mb-3">{{ m.version }} {{ facility.facilityVersion }}</v-chip>
    <FormNotice v-if="error || formError || failed" type="error">{{ error || formError || m.loadFailed }}</FormNotice>
    <FormNotice v-else-if="!view" type="info">{{ m.catalogHint }}</FormNotice>
    <AppForm :loading="loading || saving" :submit-label="m.submit" @submit="save">
      <template v-if="view" #actions><span /></template>
      <FormSection id="base" :title="m.details">
        <v-row dense>
          <v-col cols="12" md="4"
            ><v-autocomplete
              :label="m.contract"
              :items="contracts"
              item-title="description"
              item-value="code"
              :model-value="form.contractCode"
              :rules="[() => required(form.contractId)]"
              :readonly="locked || edit"
              :loading="loading"
              v-bind="server('contractId')"
              @update:model-value="selectContract"
          /></v-col>
          <v-col cols="12" md="8"
            ><v-text-field
              v-model="productTitle"
              :label="m.title"
              maxlength="150"
              :rules="[required, rules.maxLength(150)]"
              :readonly="locked"
              v-bind="server('title')"
          /></v-col>
          <v-col v-for="key in ['startDate', 'endDate'] as const" :key="key" cols="12" md="6">
            <PersianDateField
              :model-value="form[key] ?? undefined"
              :label="key === 'startDate' ? m.start : m.end"
              :disabled="locked"
              :clearable="key === 'endDate'"
              :rules="
                key === 'startDate' ? mandatory : [(v: unknown) => !v || !form.startDate || String(v) >= form.startDate || m.wrongDates]
              "
              v-bind="server(key)"
              @update:model-value="form[key] = typeof $event === 'string' ? $event : null"
            />
          </v-col>
          <v-col v-for="[key, source, label] in baseFields" :key="key" cols="12" md="6">
            <v-autocomplete
              :model-value="form[key]"
              :items="lookups[source]"
              :label="label"
              :no-data-text="m.unavailable"
              :rules="mandatory"
              :readonly="locked || (edit && key === 'subLedgerId')"
              v-bind="server(key)"
              @update:model-value="changeLookup(key, $event)"
            />
          </v-col>
          <v-col cols="12" :md="(connectedAccounts?.length ?? 0) > 2 ? 12 : 6"
            ><v-autocomplete
              v-model="connectedAccounts"
              multiple
              chips
              :items="accounts"
              item-value="id"
              item-title="description"
              :label="m.accounts"
              :readonly="locked"
              v-bind="server('connectedAccountTypeIdList')"
          /></v-col>
          <v-col cols="12" md="6"
            ><v-autocomplete
              v-model="contractTypes"
              multiple
              chips
              :items="forms"
              item-value="id"
              item-title="description"
              :label="m.forms"
              :readonly="locked"
              v-bind="server('contractFormTypeIdList')"
          /></v-col>
          <v-col v-for="[key, label] in flags" :key="key" cols="12" sm="6" lg="3"
            ><v-checkbox
              v-model="form[key]"
              :label="label"
              :readonly="locked || (edit && special.includes(key)) || (murabaha && key === 'instalmentFlag')"
              hide-details="auto"
          /></v-col>
          <v-col v-if="form.fundsFlag" cols="12" md="6"
            ><v-autocomplete
              v-model="form.subsystemCode"
              :items="systems"
              item-title="description"
              item-value="code"
              :label="m.fundSystem"
              :readonly="locked"
          /></v-col>
          <template v-if="form.leasingFlag"
            ><v-col cols="12" md="6"
              ><v-autocomplete
                v-model="form.leasingDepositLedgerAlias"
                :items="lookups.leasingLedger"
                :label="m.leasingLedger"
                :readonly="locked"
            /></v-col>
            <v-col cols="12" md="6"
              ><v-autocomplete
                v-model="form.leasingDepositBranchCode"
                :items="lookups.leasingBranch"
                :label="m.leasingBranch"
                :readonly="locked" /></v-col
          ></template>
        </v-row>
      </FormSection>
      <FormSection id="limits" :title="m.ceilings">
        <v-row dense>
          <v-col v-for="(key, i) in ['amountMin', 'amountMax'] as const" :key="key" cols="12" sm="6">
            <MoneyInput
              :variant="customizer.textFieldVariant"
              :model-value="form[key] ?? undefined"
              @update:model-value="form[key] = $event"
              :label="(i ? m.maximum : m.minimum) + ' ' + m.principal"
              :readonly="locked"
              :rules="[
                ...(edit || rial ? mandatory : []),
                () => amountRule(form[key]),
                () => !rial || positive(form[key]),
                () => !i || maximum(form.amountMin)(form[key])
              ]"
              v-bind="server(key)"
            />
          </v-col>
          <template v-for="range in displayedRanges" :key="range.title">
            <v-col v-for="(key, i) in range.keys" :key="key" cols="12" sm="6">
              <v-text-field
                v-model="form[key]"
                :label="(i ? m.maximum : m.minimum) + ' ' + range.title"
                :readonly="locked"
                :maxlength="range.length"
                :inputmode="range.places ? 'decimal' : 'numeric'"
                :rules="[
                  ...((edit && key.startsWith('duration')) ||
                  (creating && (key.startsWith('interestRate') || key.startsWith('penaltyRate')))
                    ? mandatory
                    : []),
                  ...(rial && key.startsWith('interestRate') ? [rules.min(0.01)] : []),
                  ...(key === 'durationMax' ? [rules.min(1)] : []),
                  decimal(range.places, range.places ? 99.99 : undefined),
                  ...(i ? [maximum(form[range.keys[0]])] : [])
                ]"
                v-bind="server(key)"
              />
            </v-col>
          </template>
        </v-row>
      </FormSection>
      <FormSection id="parameters" :title="m.parameters">
        <v-row dense>
          <v-col v-for="[key, source, label] in parameterFields" :key="key" cols="12" md="6"
            ><v-autocomplete
              :model-value="form[key]"
              :items="lookups[source]"
              :no-data-text="m.unavailable"
              :label="label"
              :readonly="locked"
              :rules="key === 'penaltyCalculationBaseId' || (rial && key === 'loanInterestModelId') ? [required, positiveId] : []"
              v-bind="server(key)"
              @update:model-value="changeLookup(key, $event)"
          /></v-col>
          <v-col cols="12" md="6"
            ><v-autocomplete
              v-model="form.interestCalculationMethodIdList"
              multiple
              :items="lookups.methods"
              :rules="rial ? mandatory : []"
              v-bind="server('interestCalculationMethodIdList')"
              :label="m.methods"
              :readonly="locked"
          /></v-col>
          <v-col cols="12" md="6"
            ><v-text-field
              v-model="form.minRatioOfAdvancePayFor"
              :label="m.advance"
              inputmode="decimal"
              maxlength="5"
              :rules="[required, decimal(2)]"
              :readonly="locked"
              v-bind="server('minRatioOfAdvancePayFor')"
          /></v-col>
          <v-col v-for="[key, label] in factors" :key="key" cols="12" md="6">
            <v-text-field
              v-model="form[key]"
              :label="label"
              inputmode="decimal"
              :rules="[...(creating ? mandatory : []), decimal(2, key === 'fieldBankShareInterestPercent' ? 100 : undefined)]"
              :readonly="locked"
              v-bind="server(key)"
            />
          </v-col>
        </v-row>
        <h3 class="text-subtitle-1 my-4">{{ m.redemption }}</h3>
        <v-row dense>
          <v-col cols="12" sm="6" lg="3"><v-text-field :model-value="form.redemptionDay" :label="m.extraDays" readonly /></v-col>
          <v-col cols="12" sm="6" lg="3"><v-text-field :model-value="form.redemptionPercentOfInterest" :label="m.future" readonly /></v-col>
          <v-col cols="12" sm="6" lg="3"
            ><v-text-field :model-value="form.discountReductionPercent" :label="m.discount + ' — ' + m.future" readonly
          /></v-col>
          <v-col cols="12" sm="6" lg="3"><v-text-field :model-value="form.discountReductionDay" :label="m.days" readonly /></v-col>
        </v-row>
        <template v-if="factoring">
          <h3 class="text-subtitle-1 my-4">{{ m.factoring }}</h3>
          <v-row dense>
            <v-col cols="12"
              ><v-autocomplete v-model="form.targetCustomers" :label="m.targets" :items="lookups.targets" multiple chips :readonly="locked"
            /></v-col>
            <v-col v-for="field in factoringFields" :key="field.key" cols="12" md="6">
              <v-text-field
                v-model="form[field.key]"
                :label="field.label"
                :readonly="locked"
                :maxlength="field.places ? 6 : undefined"
                :rules="[decimal(field.places, field.places ? 100 : undefined)]"
                v-bind="server(field.key)"
              />
            </v-col>
          </v-row>
        </template>
        <div class="d-flex flex-wrap align-center justify-space-between ga-3 my-4">
          <h3 class="text-subtitle-1">{{ m.collaterals }}</h3>
          <v-btn
            v-if="!view"
            type="button"
            color="primary"
            variant="flat"
            :prepend-icon="'svg:' + mdiPlus"
            :disabled="locked"
            @click="addCollateral"
            >{{ m.add }}</v-btn
          >
        </div>
        <div ref="collateralRows">
          <v-row
            v-for="(a, index) in form.collateralTypeAllocatedList"
            :key="collateralKey(a)"
            :data-new-collateral="collateralKey(a) === addedKey ? '' : undefined"
            :class="collateralKey(a) === addedKey ? 'bg-lightprimary rounded-lg border-s-lg border-primary mb-3' : undefined"
          >
            <v-col v-if="collateralKey(a) === addedKey" cols="12" role="status" class="d-flex flex-wrap align-center ga-2 pb-0">
              <v-chip color="primary" variant="flat" size="small">{{ m.newCollateral }}</v-chip>
              <span class="text-body-2">{{ m.collateralHint }}</span>
            </v-col>
            <v-col cols="12" md="4"
              ><LookupField
                :model-value="
                  a.collateralType.id == null
                    ? null
                    : { id: a.collateralType.id, description: a.collateralType.description || String(a.collateralType.id) }
                "
                :api-url="lendingCollateralUrl"
                :header="collateralHeaders"
                :title="m.collateral"
                :label="m.collateral"
                display-field="description"
                browse-only
                :disabled="locked"
                :rules="[
                  required,
                  () =>
                    form.collateralTypeAllocatedList?.filter((x) => x.collateralType.id === a.collateralType.id).length === 1 || m.duplicate
                ]"
                @update:model-value="a.collateralType = $event ? { id: $event.id, description: $event.description } : { id: null }"
            /></v-col>
            <v-col v-for="key in ['principleRatioPercentile', 'interestRatioPercentile'] as const" :key="key" cols="12" md="3">
              <v-text-field
                v-model="a[key]"
                :label="key === 'principleRatioPercentile' ? m.principalRatio : m.interestRatio"
                :readonly="locked"
                inputmode="decimal"
                maxlength="6"
                :rules="[decimal(2, 999.99)]"
              />
            </v-col>
            <v-col v-if="!view" cols="auto"
              ><v-btn color="error" variant="text" :disabled="locked" @click="form.collateralTypeAllocatedList?.splice(index, 1)">{{
                m.remove
              }}</v-btn></v-col
            >
          </v-row>
        </div>
      </FormSection>
      <FormSection id="special" :title="m.special">
        <LookupField
          v-model="profile"
          :header="profileHeaders"
          :api-url="profilesUrl"
          :label="m.profile"
          :title="m.profile"
          :disabled="locked"
          :rules="mandatory"
          :error-messages="errors.financialProfileId"
          browse-only
        />
      </FormSection>
    </AppForm>
  </div>
</template>
