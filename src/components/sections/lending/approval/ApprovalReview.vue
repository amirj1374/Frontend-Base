<script setup lang="ts">
import { formatPersianDate } from '@/forms/persianDate';
import { computed } from 'vue';
import { messages } from '@/messages';
import FormNotice from '@/components/common/FormNotice.vue';
import type { PreparedApproval } from '@/services/modules/approvalRegistration';
import type { Customer, ProductSelection } from '@/services/modules/approval';
const props = defineProps<{ payload: PreparedApproval; customer: Customer; product: ProductSelection; saving: boolean }>();
defineEmits<{ back: []; confirm: [] }>();
const m = messages.registration;
const rows = computed(() => {
  const { customer, product, payload: p } = props;
  return [
    [messages.approval.customer, customer.name + ' • ' + p.customerId],
    [messages.lending.contract, product.contractTitle],
    [messages.lending.facility, product.title],
    [messages.approval.account, p.loanStepsAndOptionDTO.accountId],
    [m.requestNumber, p.requestNumber],
    [messages.inquiry.iranScore, p.approvalDTO.sap.iranCreditRatingScore],
    [messages.inquiry.iranRating, p.approvalDTO.sap.iranCreditRatingRating],
    [messages.inquiry.payesh, p.payeshInfoDTO.isPayeshEnabled ? messages.inquiry.yes : messages.inquiry.no],
    ...(p.payeshInfoDTO.isPayeshEnabled
      ? [
          [messages.inquiry.payeshAccount, p.payeshInfoDTO.accountID],
          [messages.inquiry.from, formatPersianDate(p.payeshInfoDTO.startDate)],
          [messages.inquiry.to, formatPersianDate(p.payeshInfoDTO.endDate)]
        ]
      : []),
    ...(p.goodsFlag
      ? [
          [m.goodsList, p.goodsDTOList.length],
          ...p.goodsDTOList.map((row) => [row.goodsType, (row.count * row.goodsPrice).toLocaleString('fa-IR')])
        ]
      : p.goodsDTO
        ? [
            [m.otherDesc, p.goodsDTO.description],
            [m.total, p.goodsDTO.goodsPrice.toLocaleString('fa-IR')]
          ]
        : []),
    [m.requestAmount, p.requestInfoDTO.requestAmount.toLocaleString('fa-IR')],
    [m.approvalNumber, p.approvalDTO.approvalNumber],
    [m.approvalAmount, p.loanStepsAndOptionDTO.approvalAmount.toLocaleString('fa-IR')],
    [m.approvalDate, formatPersianDate(p.approvalDTO.approvalDate)],
    [m.expirationDate, formatPersianDate(p.approvalDTO.expirationDate)],
    [m.interestRate, p.loanStepsAndOptionDTO.interestRate],
    [m.duration, p.loanStepsAndOptionDTO.loanDurationDay],
    [m.due, formatPersianDate(p.installmentLoanStepsDTO.contractDueDate)]
  ];
});
</script>
<template>
  <v-dialog :model-value="true" max-width="760" scrollable :persistent="saving" @update:model-value="!$event && !saving && $emit('back')">
    <v-card :title="m.reviewTitle">
      <v-card-text>
        <FormNotice type="info">{{ m.warning }}</FormNotice>
        <v-row dense>
          <v-col v-for="([label, value], index) in rows" :key="index" cols="12" sm="6"
            ><div class="text-caption text-medium-emphasis">{{ label }}</div>
            <strong>{{ value }}</strong></v-col
          >
        </v-row>
      </v-card-text>
      <v-card-actions class="justify-center flex-wrap"
        ><v-btn :disabled="saving" @click="$emit('back')">{{ m.edit }}</v-btn
        ><v-btn color="primary" variant="flat" :loading="saving" @click="$emit('confirm')">{{ m.confirm }}</v-btn></v-card-actions
      >
    </v-card>
  </v-dialog>
</template>
