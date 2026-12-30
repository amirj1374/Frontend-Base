<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { messages } from '@/messages';
import LookupField from '@/components/common/LookupField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import { catalog, resolveContract, type ProductContract, type Facility } from '@/services/modules/facility';
import { productClient, productsUrl, asNumber, type ProductSelection } from '@/services/modules/approval';
const model = defineModel<ProductSelection | null>({ required: true });
const m = messages.lending;
const contracts = ref<ProductContract[]>([]);
const selected = ref(model.value?.contractCode);
const id = ref(model.value?.contractId);
const loading = ref(false),
  failed = ref(false);
const client = computed(() => (id.value ? productClient(id.value) : undefined));
const headers = [
  { key: 'facilityCode', title: m.code, sortable: false },
  { key: 'title', title: m.title, sortable: false },
  { key: 'currencyCode', title: m.currency, sortable: false }
];
let revision = 0;
onBeforeUnmount(() => revision++);
async function load() {
  const request = ++revision;
  loading.value = true;
  failed.value = false;
  try {
    const rows = await catalog();
    if (request !== revision) return;
    contracts.value = rows;
    if (!rows.length) failed.value = true;
  } catch {
    if (request === revision) failed.value = true;
  } finally {
    if (request === revision) loading.value = false;
  }
}
watch(model, (value) => {
  if (value) {
    selected.value = value.contractCode;
    id.value = value.contractId;
  }
});
async function choose(code?: string) {
  const request = ++revision;
  selected.value = code;
  id.value = undefined;
  model.value = null;
  failed.value = false;
  loading.value = false;
  if (!code) return;
  const contract = contracts.value.find((c) => c.code === code);
  if (!contract) return;
  loading.value = true;
  try {
    const resolved = await resolveContract(contract);
    if (request === revision) id.value = resolved.id;
  } catch {
    if (request === revision) failed.value = true;
  } finally {
    if (request === revision) loading.value = false;
  }
}
type FacilityRow = Pick<Facility, 'facilityId' | 'title' | 'currencyCode' | 'facilityCode' | 'contractId' | 'activeFlag'>;
function select(product: FacilityRow | null) {
  model.value = null;
  if (!product) return;
  const facilityId = asNumber(product.facilityId);
  const contract = contracts.value.find((c) => c.code === selected.value);
  if (
    !contract ||
    !id.value ||
    !facilityId ||
    !product.title ||
    !product.facilityCode ||
    !product.currencyCode ||
    product.activeFlag === false ||
    (product.contractId != null && product.contractId !== id.value)
  ) {
    failed.value = true;
    return;
  }
  failed.value = false;
  model.value = {
    contractId: id.value,
    contractCode: contract.code,
    contractTitle: contract.description,
    facilityId,
    facilityCode: product.facilityCode,
    title: product.title,
    currencyCode: product.currencyCode
  };
}
void load();
</script>
<template>
  <v-row dense>
    <v-col cols="12" md="5">
      <v-autocomplete
        :model-value="selected"
        :items="contracts"
        item-title="description"
        item-value="code"
        :label="m.contract"
        clearable
        :loading="loading"
        @update:model-value="choose"
      />
    </v-col>
    <v-col cols="12" md="7">
      <LookupField
        :model-value="model"
        :api-url="productsUrl"
        :client="client"
        :disabled="!client"
        :label="m.facility"
        :title="messages.approval.facilitySelect"
        :header="headers"
        display-field="title"
        unique-key="facilityId"
        browse-only
        @update:model-value="select"
      />
    </v-col>
  </v-row>
  <FormNotice v-if="failed" type="error" retryable @retry="selected && contracts.length ? choose(selected) : load()">{{
    m.loadFailed
  }}</FormNotice>
</template>
