<script setup lang="ts">
import LookupField from '@/components/common/LookupField.vue';
import { messages } from '@/messages';
import { loansUrl, loanClient, type LoanFile } from '@/services/modules/approval';
const model = defineModel<LoanFile | null>({ required: true });
const m = messages.approval;
const headers = [
  { key: 'loanFileNumber', title: m.file, sortable: false },
  { key: 'customerCodes', title: m.customerNumber, excludeFromForm: true, sortable: false },
  { key: 'customerTitle', title: m.customerName, excludeFromForm: true, sortable: false },
  { key: 'contractTitle', title: messages.lending.contract, excludeFromForm: true, sortable: false },
  { key: 'facilityTitle', title: messages.lending.facility, excludeFromForm: true, sortable: false },
  { key: 'currencyCode', title: messages.lending.currency, excludeFromForm: true, sortable: false },
  { key: 'branchCode', title: m.branch, excludeFromForm: true, sortable: false }
];
</script>
<template>
  <LookupField
    v-model="model"
    :label="m.file"
    :title="m.loanSelect"
    :header="headers"
    :api-url="loansUrl"
    :client="loanClient"
    display-field="loanFileNumber"
    unique-key="loanFileNumber"
  />
</template>
