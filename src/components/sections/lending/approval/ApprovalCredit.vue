<script setup lang="ts">
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';
import { required } from '@/forms/facility';
import { persons } from '@/services/modules/approvalCredit';
import type { RequestDraft } from '@/services/modules/approvalRegistration';
import type { ProductSelection } from '@/services/modules/approval';
import PersianDateField from '@/components/common/PersianDateField.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import CustomerAccountSelector from './CustomerAccountSelector.vue';
defineProps<{ customerId?: number; product: ProductSelection | null }>();
const credit = defineModel<RequestDraft['credit']>('credit', { required: true });
const payesh = defineModel<RequestDraft['payesh']>('payesh', { required: true });
const m = messages.inquiry;
const customizer = useCustomizerStore();
</script>
<template>
  <FormNotice type="info">{{ m.scoreHint }}</FormNotice>
  <v-row dense>
    <v-col cols="12" sm="6"
      ><v-select
        v-model="credit.personType"
        :items="persons"
        :label="m.personType"
        :rules="[required]"
        :variant="customizer.textFieldVariant"
    /></v-col>
    <v-col cols="12" sm="6"><v-text-field v-model="credit.iranScore" :label="m.iranScore" inputmode="numeric" :rules="[required]" /></v-col>
    <v-col cols="12" md="4"><v-text-field v-model="credit.sapScore" :label="m.score" inputmode="decimal" /></v-col>
    <v-col cols="12" md="4"><v-text-field v-model="credit.sapRating" :label="m.grade" /></v-col>
    <v-col cols="12" md="4"><v-text-field v-model="credit.independent" :label="m.independent" /></v-col>
    <v-col cols="12"><v-checkbox v-model="payesh.enabled" :label="m.payesh" hide-details /></v-col>
    <template v-if="payesh.enabled">
      <v-col cols="12" md="6"><CustomerAccountSelector v-model="payesh.account" :customer-id="customerId" :product="product" /></v-col>
      <v-col cols="12" md="6"><v-text-field v-model="payesh.code" :label="m.payeshCode" /></v-col>
      <v-col cols="12" md="6"
        ><PersianDateField
          :model-value="payesh.start || undefined"
          :label="m.from"
          :rules="[required]"
          @update:model-value="payesh.start = typeof $event === 'string' ? $event : ''"
      /></v-col>
      <v-col cols="12" md="6"
        ><PersianDateField
          :model-value="payesh.end || undefined"
          :label="m.to"
          :rules="[required]"
          @update:model-value="payesh.end = typeof $event === 'string' ? $event : ''"
      /></v-col>
    </template>
  </v-row>
</template>
