<script setup lang="ts">
import FormNotice from '@/components/common/FormNotice.vue';
import { ref, onMounted } from 'vue';
import { messages } from '@/messages';
import { catalog, showFacility, type Facility, type ProductContract } from '@/services/modules/facility';
import type { ServerFieldErrors } from '@/forms';
import FacilityForm from './FacilityForm.vue';
const props = defineProps<{
  mode: 'create' | 'edit' | 'view';
  modelValue: Facility;
  loading?: boolean;
  formError?: string;
  fieldErrors?: ServerFieldErrors;
}>();
const emit = defineEmits<{ submit: [Facility] }>();
const data = ref<Facility>(),
  contracts = ref<ProductContract[]>([]),
  failed = ref(false);
async function load() {
  failed.value = false;
  try {
    const creating = props.mode === 'create';
    const record = creating ? {} : await showFacility(String(props.modelValue.facilityCode));
    contracts.value = creating
      ? await catalog()
      : [{ code: record.contractCode!, description: record.contractDescription!, facilityDTOS: [] }];
    data.value = record;
  } catch {
    failed.value = true;
  }
}
onMounted(load);
</script>
<template>
  <FormNotice v-if="failed" type="error" retryable @retry="load">{{ messages.lending.loadFailed }}</FormNotice>
  <FacilityForm
    v-else-if="data"
    :mode="mode"
    :facility="data"
    :contracts="contracts"
    :saving="loading"
    :form-error="formError"
    :field-errors="fieldErrors"
    @submit="emit('submit', $event)"
  />
  <v-progress-linear v-else indeterminate />
</template>
