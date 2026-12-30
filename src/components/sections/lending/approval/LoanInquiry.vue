<script setup lang="ts">
import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import FormNotice from '@/components/common/FormNotice.vue';
import { messages } from '@/messages';
import type { LoanFile } from '@/services/modules/approval';
import { inquire, loadLedger, type Details, type InquiryKind } from '@/services/modules/loanInquiry';
import { inquirySections, ledgerRows } from './inquirySections';
import LoanFileLookup from './LoanFileLookup.vue';

const props = defineProps<{ kind?: InquiryKind }>();
const m = messages.inquiry;
const file = ref<LoanFile | null>(null);
const selected = ref<InquiryKind>();
const result = shallowRef<Details>();
const ledger = shallowRef<Details>();
const busy = ref(false),
  ledgerBusy = ref(false);
const error = ref(''),
  ledgerError = ref('');
const sections = computed(() =>
  file.value && selected.value && result.value ? inquirySections(selected.value, file.value, result.value) : []
);
const rows = computed(() => ledgerRows(ledger.value));
let active: AbortController | undefined;
function clear() {
  active?.abort();
  busy.value = ledgerBusy.value = false;
  result.value = ledger.value = undefined;
  error.value = ledgerError.value = '';
  selected.value = undefined;
}
watch([file, () => props.kind], clear, { flush: 'sync' });
onBeforeUnmount(clear);
async function show(kind: InquiryKind) {
  if (!file.value || busy.value) return;
  clear();
  selected.value = kind;
  const controller = (active = new AbortController());
  busy.value = true;
  try {
    const response = await inquire(kind, file.value, controller.signal);
    if (!controller.signal.aborted) result.value = response;
  } catch (e) {
    if (!controller.signal.aborted)
      error.value = e instanceof Error && [m.missing, m.mismatch].includes(e.message) ? e.message : messages.approval.fetchFailed;
  } finally {
    if (!controller.signal.aborted) busy.value = false;
  }
}
async function showLedger() {
  if (!file.value || !result.value || selected.value !== 'loan' || ledgerBusy.value || !active) return;
  const { signal } = active;
  ledgerBusy.value = true;
  ledgerError.value = '';
  try {
    const response = await loadLedger(file.value, signal);
    if (!signal.aborted) ledger.value = response;
  } catch (e) {
    if (!signal.aborted)
      ledgerError.value = e instanceof Error && [m.mismatch, m.ledgerEmpty].includes(e.message) ? e.message : messages.approval.fetchFailed;
  } finally {
    if (!signal.aborted) ledgerBusy.value = false;
  }
}
</script>
<template>
  <AppForm hide-actions>
    <FormSection id="lookup" :title="messages.approval.loanSelect">
      <v-row align="center" dense>
        <v-col cols="12" md="6"><LoanFileLookup v-model="file" /></v-col>
        <v-col cols="12" md="6" class="d-flex flex-wrap ga-2">
          <v-btn
            v-if="!kind || kind === 'approval'"
            type="button"
            color="primary"
            :disabled="!file || busy"
            :loading="busy && selected === 'approval'"
            @click="show('approval')"
            >{{ m.approval }}</v-btn
          >
          <v-btn
            v-if="!kind || kind === 'loan'"
            type="button"
            color="primary"
            :variant="kind ? 'flat' : 'tonal'"
            :disabled="!file || busy"
            :loading="busy && selected === 'loan'"
            @click="show('loan')"
            >{{ m.loan }}</v-btn
          >
        </v-col>
      </v-row>
      <v-row v-if="file && !result" dense>
        <v-col cols="12" sm="4">{{ messages.approval.customerName }} · {{ file.customerTitle }}</v-col>
        <v-col cols="12" sm="4">{{ messages.lending.contract }} · {{ file.contractTitle }}</v-col>
        <v-col cols="12" sm="4">{{ messages.lending.facility }} · {{ file.facilityTitle }}</v-col>
      </v-row>
      <FormNotice v-if="error" type="error">{{ error }}</FormNotice>
    </FormSection>
    <FormSection v-for="section in sections" :key="section.id" :id="section.id" :title="section.title">
      <template v-for="(row, index) in section.rows" :key="index">
        <v-divider v-if="index" class="my-3" />
        <v-row dense>
          <v-col v-for="(field, j) in row" :key="j" cols="12" sm="6" :md="field.value.length > 50 ? 12 : 4">
            <div class="text-caption text-medium-emphasis">{{ field.label }}</div>
            <strong class="text-break">{{ field.value }}</strong>
          </v-col>
        </v-row>
      </template>
    </FormSection>
    <FormSection v-if="result && selected === 'loan'" id="ledger" :title="m.ledger">
      <v-btn v-if="!ledger" type="button" color="primary" variant="tonal" :loading="ledgerBusy" @click="showLedger">{{
        m.ledgerLoad
      }}</v-btn>
      <FormNotice v-if="ledgerError" type="error">{{ ledgerError }}</FormNotice>
      <template v-if="ledger">
        <p v-if="ledger.financialProfileName" class="mb-3">{{ m.profile }} · {{ ledger.financialProfileName }}</p>
        <v-table v-if="rows.length" density="compact">
          <thead>
            <tr>
              <th>{{ messages.registration.code }}</th>
              <th>{{ m.details }}</th>
              <th>{{ m.side }}</th>
              <th>{{ m.amount }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, n) in rows" :key="n">
              <td v-for="(value, j) in row" :key="j">{{ value }}</td>
            </tr>
          </tbody>
        </v-table>
        <FormNotice v-else type="info">{{ m.ledgerEmpty }}</FormNotice>
      </template>
    </FormSection>
  </AppForm>
</template>
