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
import InstrumentFields from './InstrumentFields.vue';
import {
  blankInstrument,
  instrumentKind,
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
const value = computed(() => (kind.value === 'note' ? sheets(fields.value) * (fields.value.price ?? 0) : total.value));
watch(type, () => {
  fields.value = blankInstrument();
  total.value = undefined;
  due.value = '';
  description.value = '';
});
const revision = computed(() => [fields.value, owner.value, type.value, total.value, due.value, description.value, rate.value]);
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
  const payload = registration(owner.value, type.value, value.value, rate.value, description.value, due.value, fields.value);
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
            :rules="[required, () => !!kind || m.unavailable]"
            browse-only
        /></v-col>
        <v-col cols="12" md="4"
          ><v-text-field readonly :loading="!!kind && rate == null && !failed" :label="m.rate" :model-value="rate"
        /></v-col>
        <v-col v-if="failed" cols="12"
          ><FormNotice type="error" retryable @retry="retry++">{{ messages.approval.fetchFailed }}</FormNotice></v-col
        >
        <v-col cols="12" v-if="type && !kind"
          ><FormNotice type="info">{{ m.unavailable }}</FormNotice></v-col
        >
        <InstrumentFields v-if="kind" v-model="fields" :kind="kind" />
        <v-col v-if="kind === 'note'" cols="12" md="6"><v-text-field readonly :label="m.total" :model-value="money(value)" /></v-col>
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
        <v-col cols="12"><v-textarea v-model="description" maxlength="150" rows="2" auto-grow :label="m.description" /></v-col>
      </v-row>
    </FormSection>
  </PledgeTransaction>
</template>
