<script setup lang="ts">
import { ref, watch, computed, shallowRef } from 'vue';
import { AppForm } from '@amirjalili1374/ui-kit/forms';
import { useFormValidation } from '@/forms';
import { messages } from '@/messages';
import FormNotice from '@/components/common/FormNotice.vue';
import { money, type Receipt } from '@/services/modules/loanCollateral';
const props = defineProps<{
  label: string;
  revision: unknown;
  prepare: () => Promise<{ summary: string[]; save: () => Promise<Receipt> }>;
}>();
const emit = defineEmits<{ busy: [value: boolean]; reset: [] }>();
const m = messages.pledge;
const { formRef, isSubmitting, submit, formErrors, resetValidation } = useFormValidation();
const review = shallowRef<Awaited<ReturnType<typeof props.prepare>>>();
const receipt = ref<Receipt>(),
  error = ref(''),
  checking = ref(false),
  uncertain = ref(false);
const busy = computed(() => checking.value || isSubmitting.value);
watch(busy, (value) => emit('busy', value), { flush: 'sync' });
let generation = 0;
watch(
  () => props.revision,
  () => {
    generation++;
    review.value = undefined;
    error.value = '';
    if (formErrors.value.length) resetValidation();
  },
  { deep: true, flush: 'sync' }
);
async function check() {
  if (busy.value || review.value || uncertain.value || receipt.value) return;
  const current = generation;
  checking.value = true;
  error.value = '';
  if (formErrors.value.length) resetValidation();
  try {
    const result = await props.prepare();
    if (current === generation) review.value = result;
  } catch (e) {
    if (current === generation)
      error.value =
        e instanceof Error &&
        [
          m.choose,
          m.select,
          m.pending,
          messages.specialist.invalid,
          messages.specialist.exceeded,
          messages.specialist.badAccount,
          messages.specialist.badLetterDate,
          messages.specialist.dateOrder
        ].includes(e.message)
          ? e.message
          : messages.approval.fetchFailed;
  } finally {
    checking.value = false;
  }
}
async function confirm() {
  const selected = review.value;
  if (!selected || busy.value || uncertain.value) return;
  let sent = false;
  try {
    const result = await submit(() => {
      if (selected !== review.value) throw Error(messages.lending.invalid);
      sent = true;
      return selected.save();
    });
    if (result.ok) receipt.value = result.value;
    else if (result.reason === 'server-validation') error.value = messages.collateral.invalidData;
  } catch {
    if (sent) uncertain.value = true;
    else error.value = messages.collateral.invalidData;
  } finally {
    review.value = undefined;
  }
}
</script>
<template>
  <div class="d-flex justify-end mb-3">
    <v-btn variant="tonal" :disabled="busy" @click="emit('reset')">{{ m.reset }}</v-btn>
  </div>
  <template v-if="receipt">
    <FormNotice :type="receipt.sepam ? 'info' : 'success'">{{ receipt.sepam ? m.sepam : receipt.code ? m.success : m.done }}</FormNotice>
    <v-card class="pa-4">
      <div v-if="receipt.code">{{ m.code }}‌ {{ receipt.code }}</div>
      <div v-if="receipt.able != null">{{ m.able }} {{ money(receipt.able) }}</div>
      <div v-if="receipt.remaining != null">{{ m.remaining }} {{ money(receipt.remaining) }}</div>
      <div v-for="(voucher, i) in receipt.vouchers" :key="i">{{ m.vouchers }} {{ voucher }}</div>
      <v-btn v-if="receipt.code" class="mt-4" color="primary" to="/collateral/assign">{{ m.assign }}</v-btn>
    </v-card>
  </template>
  <template v-else>
    <FormNotice v-if="uncertain" type="error">{{ messages.lending.failed }}</FormNotice>
    <div :inert="busy || uncertain">
      <AppForm ref="formRef" :loading="checking" :submit-label="label" :hide-actions="uncertain" @submit="check"><slot /></AppForm>
    </div>
    <FormNotice v-if="error" type="error">{{ error }}</FormNotice>
    <FormNotice v-for="message in formErrors" :key="message" type="error">{{ message }}</FormNotice>
  </template>
  <v-dialog :model-value="!!review" persistent scrollable max-width="620">
    <v-card :title="label">
      <v-card-text
        ><FormNotice type="info">{{ m.warning }}</FormNotice>
        <div v-for="(line, index) in review?.summary" :key="index" class="py-2">{{ line }}</div>
      </v-card-text>
      <v-card-actions
        ><v-btn :disabled="busy" @click="review = undefined">{{ messages.lending.cancel }}</v-btn>
        <v-btn color="primary" variant="flat" :loading="isSubmitting" @click="confirm">{{ m.confirm }}</v-btn></v-card-actions
      >
    </v-card>
  </v-dialog>
</template>
