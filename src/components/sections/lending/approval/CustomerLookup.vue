<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue';
import { mdiMagnify } from '@mdi/js';
import FormNotice from '@/components/common/FormNotice.vue';
import { messages } from '@/messages';
import { asNumber, searchCustomer, type Customer } from '@/services/modules/approval';
const props = defineProps<{ ownerLookup?: boolean }>();
const model = defineModel<Customer | null>({ required: true });
const m = messages.approval;
const number = ref(String(model.value?.externalRef ?? ''));
const loading = ref(false),
  error = ref('');
let pending: AbortController | undefined;
function cancel() {
  pending?.abort();
  loading.value = false;
  error.value = '';
}
onBeforeUnmount(cancel);
watch(model, (value, old) => {
  if (value) number.value = String(value.externalRef);
  else if (old && asNumber(number.value) === old.externalRef) number.value = '';
});
function change(value: string | null) {
  cancel();
  number.value = value ?? '';
  model.value = null;
}
async function find() {
  if (loading.value || model.value) return;
  const externalRef = asNumber(number.value);
  cancel();
  model.value = null;
  if (!externalRef) {
    error.value = m.customerInvalid;
    return;
  }
  const controller = (pending = new AbortController());
  loading.value = true;
  try {
    const result = await searchCustomer(externalRef, controller.signal, props.ownerLookup);
    if (controller.signal.aborted) return;
    if (!result) error.value = m.notFound;
    else if (result.blocked) error.value = m.stopped;
    else model.value = result.customer;
  } catch (e) {
    if (!controller.signal.aborted)
      error.value = (e as { response?: { status?: number } })?.response?.status === 404 ? m.notFound : m.fetchFailed;
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}
</script>
<template>
  <v-row dense align="start">
    <v-col cols="12" sm="5" md="4">
      <v-text-field
        :model-value="number"
        :label="m.customerNumber"
        :error-messages="error"
        inputmode="numeric"
        clearable
        @update:model-value="change"
        @keydown.enter.prevent="find"
      />
    </v-col>
    <v-col cols="auto" class="pt-3"
      ><v-btn type="button" color="primary" :prepend-icon="'svg:' + mdiMagnify" :loading="loading" :disabled="!!model" @click="find">{{
        m.customerSearch
      }}</v-btn></v-col
    >
    <v-col cols="12" md
      ><v-text-field :label="m.customerName" readonly :model-value="model?.name || (model ? messages.common.unknown : '')"
    /></v-col>
  </v-row>
  <FormNotice v-if="model?.warning" type="info">{{ model.warning }}</FormNotice>
</template>
