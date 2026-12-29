<script setup lang="ts">
import FormNotice from '@/components/common/FormNotice.vue';
import { ref, watch } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
import { rules, normalizeDigits } from '@/forms';
import { catalog, resolveContract, type ProductContract } from '@/services/modules/facility';
const m = messages.lending;
type Criteria = { facilityCode?: string; title?: string; contractId?: number; contractCode?: string };
const props = defineProps<{ modelValue: Criteria }>();
const emit = defineEmits<{ apply: [Criteria] }>();
const draft = ref<Criteria>({ ...props.modelValue });
watch(
  () => props.modelValue,
  (value) => (draft.value = { ...value })
);
const contracts = ref<ProductContract[]>([]),
  busy = ref(false),
  failed = ref(false);
async function load(open: boolean) {
  if (!open || contracts.value.length || busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    contracts.value = await catalog();
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}
async function apply() {
  if (busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const c = contracts.value.find((row) => row.code === draft.value.contractCode);
    const id = c ? (await resolveContract(c)).id : draft.value.contractCode ? draft.value.contractId : undefined;
    emit('apply', {
      facilityCode: normalizeDigits(draft.value.facilityCode ?? '').trim() || undefined,
      title: draft.value.title?.trim() || undefined,
      contractCode: draft.value.contractCode || undefined,
      contractId: id
    });
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <AppForm :submit-label="messages.common.search" :loading="busy" @submit="apply">
    <FormSection id="search" :title="m.search">
      <FormNotice v-if="failed" type="error">{{ m.loadFailed }}</FormNotice>
      <v-text-field v-model="draft.facilityCode" clearable :label="m.code" :rules="[rules.digits()]" maxlength="30" />
      <v-text-field v-model="draft.title" clearable :label="m.title" maxlength="150" />
      <v-autocomplete
        v-model="draft.contractCode"
        :items="contracts"
        item-title="description"
        item-value="code"
        clearable
        :label="m.contract"
        :loading="busy"
        @update:menu="load"
      />
    </FormSection>
  </AppForm>
</template>
