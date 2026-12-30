<script setup lang="ts">
import { computed, watch, ref, onBeforeUnmount } from 'vue';
import { messages } from '@/messages';
import LookupField from '@/components/common/LookupField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import { verifyAccountCurrency, accountClient, accountsUrl, type Account, type ProductSelection } from '@/services/modules/approval';
const props = defineProps<{ customerId?: number; product: ProductSelection | null }>();
const model = defineModel<Account | null>({ required: true });
const m = messages.approval;
const headers = [
  { key: 'code', title: m.accountCode, sortable: false },
  { key: 'description', title: m.accountTitle, sortable: false }
];
const client = computed(() => (props.customerId && props.product ? accountClient(props.customerId, props.product) : undefined));
const checking = ref(false),
  error = ref('');
let pending: AbortController | undefined;
function cancel() {
  pending?.abort();
  checking.value = false;
  error.value = '';
}
onBeforeUnmount(cancel);
async function select(row: Account | null) {
  cancel();
  model.value = null;
  if (!row || !props.product || !props.customerId) return;
  const controller = (pending = new AbortController());
  checking.value = true;
  try {
    await verifyAccountCurrency(row.code, props.product.currencyCode, controller.signal);
    if (!controller.signal.aborted) model.value = row;
  } catch (e) {
    if (!controller.signal.aborted)
      error.value =
        e instanceof Error && e.message === messages.registration.currencyError ? e.message : messages.registration.currencyUnknown;
  } finally {
    if (!controller.signal.aborted) checking.value = false;
  }
}
watch(client, () => {
  cancel();
  model.value = null;
});
</script>
<template>
  <LookupField
    :model-value="model"
    @update:model-value="select"
    :client="client"
    :api-url="accountsUrl"
    :label="m.account"
    :title="m.accountSelect"
    :header="headers"
    :disabled="!client || checking"
    :placeholder="!client ? m.selectFirst : undefined"
    unique-key="code"
    display-field="code"
    browse-only
  />
  <v-progress-linear v-if="checking" indeterminate color="primary" />
  <FormNotice v-if="error" type="error">{{ error }}</FormNotice>
</template>
