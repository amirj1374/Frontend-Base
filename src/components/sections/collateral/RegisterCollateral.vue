<script setup lang="ts">
import PersianDateField from '@/components/common/PersianDateField.vue';
import { formatPersianDate } from '@/forms/persianDate';
import { ref, computed, watch } from 'vue';
import { FormSection } from '@amirjalili1374/ui-kit/forms';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';
import CustomerLookup from '@/components/sections/lending/approval/CustomerLookup.vue';
import LookupField from '@/components/common/LookupField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import { required } from '@/forms/facility';
import { asNumber, type Customer } from '@/services/modules/approval';
import SpecialistFields from './SpecialistFields.vue';
import { blankSpecialist, calculated, mortgage, specialistSummary } from '@/services/modules/collateralDetails';
import InstrumentFields from './InstrumentFields.vue';
import {
  blankInstrument,
  instrumentKind,
  missingInstrument,
  sheets,
  registration,
  createPledge,
  getRate,
  typesUrl,
  typeClient,
  money,
  type PledgeType
} from '@/services/modules/loanCollateral';
import PledgeTransaction from './PledgeTransaction.vue';
const unavailable = messages.specialist.unsupported;
const m = messages.pledge,
  c = messages.collateral;
const customizer = useCustomizerStore();
const owner = ref<Customer | null>(null),
  type = ref<PledgeType | null>(null),
  total = ref<number>(),
  due = ref(''),
  description = ref('');
const rate = ref<number>(),
  failed = ref(false),
  retry = ref(0);
const headers = [
  { key: 'collateralTypeCode', title: c.code, sortable: false },
  { key: 'description', title: c.type, sortable: false }
];
const fields = ref(blankInstrument());
const kind = computed(() => instrumentKind(type.value?.collateralTypeCode));
const specialist = ref(blankSpecialist());
const specialKind = computed(() => (kind.value === 'note' || kind.value === 'contract' ? null : kind.value));
const autoTotal = computed(() =>
  kind.value === 'note'
    ? sheets(fields.value) * (fields.value.price ?? 0)
    : specialKind.value
      ? calculated(specialKind.value, specialist.value)
      : undefined
);
const value = computed(() => autoTotal.value ?? total.value);
const able = computed(() => mortgage(value.value ?? 0, rate.value ?? NaN));
watch([type, owner], () => {
  specialist.value = blankSpecialist();
  fields.value = blankInstrument();
  total.value = undefined;
  due.value = '';
  description.value = '';
});
const revision = computed(() => [
  specialist.value,
  fields.value,
  owner.value,
  type.value,
  total.value,
  due.value,
  description.value,
  rate.value
]);
watch([type, retry], async ([value], _, cleanup) => {
  rate.value = undefined;
  failed.value = false;
  if (!value || !kind.value) return;
  const controller = new AbortController();
  cleanup(() => controller.abort());
  try {
    const result = await getRate(value, controller.signal);
    if (!controller.signal.aborted) rate.value = result;
  } catch {
    if (!controller.signal.aborted) failed.value = true;
  }
});
async function prepare() {
  const payload = registration(
    owner.value,
    type.value,
    value.value,
    rate.value,
    description.value,
    due.value,
    fields.value,
    specialist.value
  );
  const summary = [
    owner.value!.externalRef + ' — ' + owner.value!.name,
    type.value!.collateralTypeCode + ' — ' + type.value!.description,
    m.total + ' ' + money(value.value),
    m.rate + ' ' + money(rate.value),
    m.able + ' ' + money(payload.collateralDTO.ableToMortgageAmount),
    ...(kind.value === 'note'
      ? [
          m.first + ' ' + fields.value.first + ' ' + m.last + ' ' + fields.value.last,
          fields.value.demand ? m.demand : formatPersianDate(due.value)
        ]
      : specialKind.value
        ? specialistSummary(specialKind.value, specialist.value)
        : [m.contractNumber + ' ' + fields.value.number, formatPersianDate(fields.value.date), fields.value.subject]),
    description.value
  ].filter(Boolean);
  return { summary, save: () => createPledge(payload) };
}
</script>
<template>
  <PledgeTransaction :revision="revision" :label="m.review" :prepare="prepare">
    <FormSection id="owner" :title="m.owner"><CustomerLookup v-model="owner" owner-lookup /></FormSection>
    <FormSection id="details" :title="m.details">
      <FormNotice type="info">{{ m.scope }}</FormNotice>
      <v-row dense>
        <v-col cols="12" md="8"
          ><LookupField
            v-model="type"
            :header="headers"
            :api-url="typesUrl"
            :client="typeClient"
            :title="c.type"
            :label="c.type"
            display-field="description"
            :rules="[required, () => !!kind || unavailable]"
            browse-only
        /></v-col>
        <v-col cols="12" md="4"
          ><v-text-field readonly :loading="!!kind && rate == null && !failed" :label="m.rate" :model-value="rate"
        /></v-col>
        <v-col v-if="failed" cols="12"
          ><FormNotice type="error" retryable @retry="retry++">{{ messages.approval.fetchFailed }}</FormNotice></v-col
        >
        <v-col cols="12" v-if="type && !kind"
          ><FormNotice type="info">{{ missingInstrument(type.collateralTypeCode) }}</FormNotice></v-col
        >
        <SpecialistFields
          v-if="specialKind"
          :key="[type?.id, owner?.externalRef].join('-')"
          v-model="specialist"
          :kind="specialKind"
          :rate="rate"
        />
        <InstrumentFields v-else-if="kind === 'note' || kind === 'contract'" v-model="fields" :kind="kind" />
        <v-col v-if="autoTotal !== undefined" cols="12" md="6"
          ><v-text-field readonly :label="m.total" :model-value="money(value && Number.isSafeInteger(value) ? value : undefined)"
        /></v-col>
        <v-col v-else-if="kind" cols="12" md="6"
          ><MoneyInput
            v-model="total"
            :variant="customizer.textFieldVariant"
            :label="m.total"
            :rules="[required, () => !!asNumber(total) || m.positive]"
        /></v-col>
        <v-col v-if="kind === 'note' && fields.demand === false" cols="12" md="6"
          ><PersianDateField
            :rules="[required]"
            :model-value="due || undefined"
            :label="m.due"
            @update:model-value="due = typeof $event === 'string' ? $event : ''"
        /></v-col>
        <v-col v-if="kind" cols="12" md="6"><v-text-field readonly :label="m.able" :model-value="money(able)" /></v-col>
        <v-col cols="12"
          ><v-textarea
            v-model="description"
            :maxlength="kind === 'guarantee' ? 220 : kind === 'zone' ? 120 : 150"
            rows="2"
            auto-grow
            :label="m.description"
        /></v-col>
      </v-row>
    </FormSection>
  </PledgeTransaction>
</template>
