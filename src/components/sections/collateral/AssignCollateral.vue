<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { FormSection } from '@amirjalili1374/ui-kit/forms';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import { messages } from '@/messages';
import { PAGE_SIZE } from '@/config/pagination';
import LoanFileLookup from '@/components/sections/lending/approval/LoanFileLookup.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import type { LoanFile } from '@/services/modules/approval';
import {
  getFile,
  changes,
  preview,
  assign,
  assignedUrl,
  tableClient,
  money,
  type Allocation,
  type FileInfo
} from '@/services/modules/loanCollateral';
import PledgeTransaction from './PledgeTransaction.vue';
import PledgePicker from './PledgePicker.vue';
const m = messages.pledge;
const file = ref<LoanFile | null>(null),
  info = ref<FileInfo>(),
  error = ref(''),
  retry = ref(0),
  pending = ref(false);
const rows = ref<Allocation[]>([]);
const revision = computed(() => [file.value, info.value, rows.value, pending.value]);
const client = computed(() => tableClient(assignedUrl, file.value?.loanFileNumber));
const headers = [
  { key: 'collateralCode', title: m.code, sortable: false },
  { key: 'collateralTypeTitle', title: messages.collateral.type, sortable: false },
  { key: 'customerName', title: m.owner, sortable: false },
  { key: 'assignedValue', title: m.amount, sortable: false }
];
watch(
  [file, retry],
  async ([value], _, cleanup) => {
    rows.value = [];
    info.value = undefined;
    error.value = '';
    pending.value = false;
    if (!value) return;
    const controller = new AbortController();
    cleanup(() => controller.abort());
    try {
      const result = await getFile(value.loanFileNumber, controller.signal);
      if (!controller.signal.aborted) info.value = result;
    } catch (e) {
      if (!controller.signal.aborted)
        error.value = e instanceof Error && e.message === m.unsupported ? m.unsupported : messages.approval.fetchFailed;
    }
  },
  { flush: 'sync' }
);
async function prepare() {
  if (!file.value || !info.value) throw Error(m.select);
  if (pending.value) throw Error(m.pending);
  const payload = changes(file.value.loanFileNumber, rows.value);
  const summary = [
    messages.approval.file + ' ' + file.value.loanFileNumber + ' — ' + (info.value.customerName || file.value.customerTitle || ''),
    ...rows.value.map((row) => m.code + ' ' + row.collateralCode + ' — ' + m.amount + ' ' + money(row.assignedValue))
  ];
  const result = await preview(payload);
  summary.push(m.remaining + ' ' + money(result));
  return { summary, save: () => assign(payload) };
}
</script>
<template>
  <PledgeTransaction :revision="revision" :label="m.preview" :prepare="prepare">
    <FormSection id="loan" :title="messages.approval.loanSelect">
      <LoanFileLookup v-model="file" />
      <FormNotice v-if="error" type="error" :retryable="error !== m.unsupported" @retry="retry++">{{ error }}</FormNotice>
      <v-progress-linear v-else-if="file && !info" color="primary" indeterminate />
      <v-row v-if="info && file" dense>
        <v-col cols="12" md="4"
          ><v-text-field readonly :label="messages.approval.customerName" :model-value="info.customerName || file.customerTitle"
        /></v-col>
        <v-col cols="12" md="4"
          ><v-text-field readonly :label="messages.lending.facility" :model-value="info.facilityTitle || file.facilityTitle"
        /></v-col>
        <v-col cols="12" md="4"><v-text-field readonly :label="m.status" :model-value="info.fileStatusTitle || file.fileStatus" /></v-col>
        <v-col cols="12" md="6"
          ><v-text-field readonly :label="messages.registration.approvalAmount" :model-value="money(info.approvalAmount)"
        /></v-col>
        <v-col cols="12" md="6"
          ><v-text-field readonly :label="m.remaining" :model-value="money(info.collateralRemainCoverageAmount)"
        /></v-col>
      </v-row>
    </FormSection>
    <FormSection id="existing" :title="m.current">
      <AtlasTable
        v-if="info && file"
        :key="file.loanFileNumber"
        :headers="headers"
        :api-resource="assignedUrl"
        :axios-instance="client"
        :actions="[]"
        unique-key="collateralCode"
        :page-size="PAGE_SIZE"
        data-mode="server"
        :auto-fetch="true"
        show-pagination
        show-refresh-button
        :height="260"
      />
      <FormNotice v-else type="info">{{ messages.approval.loanSelect }}</FormNotice>
    </FormSection>
    <FormSection id="pick" :title="m.details">
      <PledgePicker
        v-if="info && file"
        :key="file.loanFileNumber"
        :file="file.loanFileNumber"
        :rows="rows"
        @pending="pending = $event"
        @add="rows.push($event)"
      />
      <FormNotice v-else type="info">{{ m.select }}</FormNotice>
    </FormSection>
    <FormSection id="draft" :title="m.staged" v-if="rows.length">
      <v-list
        ><v-list-item
          v-for="(row, i) in rows"
          :key="row.collateralCode"
          :title="[row.collateralCode, row.collateralTypeTitle || row.collateralType].join(' — ')"
          :subtitle="m.amount + ' ' + money(row.assignedValue)"
        >
          <template #append
            ><v-btn color="error" variant="text" @click="rows.splice(i, 1)">{{ m.remove }}</v-btn></template
          >
        </v-list-item></v-list
      >
    </FormSection>
  </PledgeTransaction>
</template>
