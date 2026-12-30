<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import CustomerLookup from '@/components/sections/lending/approval/CustomerLookup.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import { messages } from '@/messages';
import { asNumber, type Customer } from '@/services/modules/approval';
import { allocation, getOwnerList, getPledge, money, type Allocation, type Pledge } from '@/services/modules/loanCollateral';
const props = defineProps<{ file: number; rows: Allocation[] }>();
const emit = defineEmits<{ add: [row: Allocation]; pending: [state: boolean] }>();
const customizer = useCustomizerStore(),
  m = messages.pledge;
const mode = ref('code'),
  code = ref(''),
  owner = ref<Customer | null>(null),
  list = ref<Pledge[]>(),
  choice = ref<number | null>(null),
  amount = ref<number>(),
  row = ref<Pledge>(),
  error = ref(''),
  loading = ref(false);
const requested = ref<number | null>(null);
watch(
  () => [code.value, mode.value, owner.value],
  () => {
    requested.value = null;
    choice.value = null;
    error.value = '';
  },
  { flush: 'sync' }
);
watch(mode, () => {
  owner.value = null;
  code.value = '';
});
watch(owner, async (value, _, cleanup) => {
  list.value = undefined;
  if (!value) return;
  const controller = new AbortController();
  cleanup(() => controller.abort());
  try {
    const items = await getOwnerList(props.file, value, controller.signal);
    if (!controller.signal.aborted) list.value = items;
  } catch {
    if (!controller.signal.aborted) error.value = messages.approval.fetchFailed;
  }
});
function search() {
  const number = asNumber(code.value);
  if (number) {
    if (error.value) requested.value = null;
    requested.value = number;
  } else error.value = m.invalidCode;
}
const selected = computed(() => (mode.value === 'code' ? requested.value : choice.value));
watch(
  selected,
  async (value, _, cleanup) => {
    amount.value = undefined;
    row.value = undefined;
    loading.value = false;
    error.value = '';
    if (!value) return;
    const controller = new AbortController();
    cleanup(() => controller.abort());
    loading.value = true;
    try {
      const result = await getPledge(props.file, value, controller.signal);
      if (!controller.signal.aborted) {
        row.value = result;
        if (result.sheetPrice != null) amount.value = result.remainMortgagedAmount;
      }
    } catch (e) {
      if (!controller.signal.aborted)
        error.value = e instanceof Error && e.message === m.unsupported ? m.unsupported : messages.approval.fetchFailed;
    } finally {
      if (!controller.signal.aborted) loading.value = false;
    }
  },
  { flush: 'sync' }
);
watch(
  () => !!selected.value || !!code.value,
  (active) => emit('pending', active),
  { flush: 'sync' }
);
function clear() {
  choice.value = null;
  code.value = '';
  requested.value = null;
  error.value = '';
}
function add() {
  if (!row.value) return;
  try {
    emit('add', allocation(row.value, amount.value, props.rows));
    clear();
  } catch (e) {
    error.value = e instanceof Error ? e.message : m.limit;
  }
}
</script>
<template>
  <v-btn-toggle v-model="mode" mandatory variant="tonal" color="primary" class="mb-4"
    ><v-btn value="code">{{ m.byCode }}</v-btn
    ><v-btn value="owner">{{ m.byOwner }}</v-btn></v-btn-toggle
  >
  <v-row v-if="mode === 'code'" dense>
    <v-col cols="12" sm="6"
      ><v-text-field v-model="code" clearable :label="m.code" inputmode="numeric" @keydown.enter.prevent="search"
    /></v-col>
    <v-col cols="auto"
      ><v-btn color="primary" :loading="loading" @click="search">{{ m.search }}</v-btn></v-col
    >
  </v-row>
  <template v-else>
    <CustomerLookup v-model="owner" owner-lookup />
    <v-autocomplete
      v-if="owner"
      v-model="choice"
      clearable
      :label="m.list"
      :loading="!list && !error"
      :items="list ?? []"
      item-value="collateralCode"
      :item-title="(item: Pledge) => [item.collateralCode, item.collateralTypeTitle].join(' — ')"
      :no-data-text="m.empty"
    />
  </template>
  <v-progress-linear v-if="loading" indeterminate color="primary" />
  <template v-if="row">
    <FormNotice v-if="row.sheetPrice != null" type="info"
      >{{ m.first }} {{ row.fromTotalTreasuryNumber }} {{ m.last }} {{ row.toTotalTreasuryNumber }}</FormNotice
    >
    <v-row dense>
      <v-col cols="12" md="4"
        ><v-text-field readonly :label="messages.collateral.type" :model-value="row.collateralTypeTitle || row.collateralType"
      /></v-col>
      <v-col cols="12" md="4"><v-text-field readonly :label="m.owner" :model-value="row.customerName || owner?.name" /></v-col>
      <v-col cols="12" md="4"><v-text-field readonly :label="m.available" :model-value="money(row.remainMortgagedAmount)" /></v-col>
      <v-col cols="12" sm="6"
        ><MoneyInput
          v-model="amount"
          :readonly="row.sheetPrice != null"
          :variant="customizer.textFieldVariant"
          :label="m.amount"
          @update:model-value="error = ''"
      /></v-col>
      <v-col cols="auto"
        ><v-btn color="primary" variant="flat" @click="add">{{ m.add }}</v-btn></v-col
      >
      <v-col cols="auto"
        ><v-btn variant="text" @click="clear">{{ messages.common.clear }}</v-btn></v-col
      >
    </v-row>
  </template>
  <FormNotice v-if="error" type="error">{{ error }}</FormNotice>
</template>
