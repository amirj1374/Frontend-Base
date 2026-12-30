<script setup lang="ts">
import { computed } from 'vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import PersianDateField from '@/components/common/PersianDateField.vue';
import { messages } from '@/messages';
import {
  forms,
  mortgage,
  validateValue,
  bondCount,
  type Field,
  type Specialist,
  type SpecialistDraft
} from '@/services/modules/collateralDetails';
import type { DepositAccount } from '@/services/modules/depositCollateral';
import { money } from '@/services/modules/loanCollateral';
import DepositLookup from './DepositLookup.vue';
defineProps<{ kind: Specialist; rate?: number }>();
const model = defineModel<SpecialistDraft>({ required: true });
const m = messages.specialist,
  customizer = useCustomizerStore();
const values = computed(() => model.value.values);
function moneyValue(value: unknown) {
  return typeof value === 'number' ? value : undefined;
}
function accountChanged(deposit?: DepositAccount) {
  model.value = { deposit, values: {} };
}
function check(field: Field) {
  const value = values.value[field.key];
  const check = validateValue(field, value);
  if (check !== true) return check;
  if (field.key === 'dueDate' && values.value.bnkGuarIssueDate && String(value) < String(values.value.bnkGuarIssueDate)) return m.dateOrder;
  if (field.key === 'serialTo' && !bondCount(values.value)) return messages.pledge.badRange;
  if (field.key === 'blockedAmount' && model.value.deposit && Number(value) > model.value.deposit.available) return m.exceeded;
  if (field.key === 'letterDateBlocking' && model.value.deposit && String(value) > model.value.deposit.businessDay) return m.badLetterDate;
  return true;
}
</script>
<template>
  <DepositLookup v-if="kind === 'deposit'" :model-value="model.deposit" @update:model-value="accountChanged" />
  <template v-if="kind !== 'deposit' || model.deposit">
    <v-col v-for="field in forms[kind]" :key="field.key" cols="12" md="6">
      <PersianDateField
        v-if="field.control === 'date'"
        :label="m[field.key]"
        :model-value="String(values[field.key] ?? '')"
        :rules="[() => check(field)]"
        @update:model-value="values[field.key] = $event"
      />
      <MoneyInput
        v-else-if="field.control === 'money'"
        :variant="customizer.textFieldVariant"
        :label="m[field.key]"
        :model-value="moneyValue(values[field.key])"
        :rules="[() => check(field)]"
        @update:model-value="values[field.key] = $event ?? undefined"
      />
      <v-text-field
        v-else
        v-model="values[field.key]"
        :label="m[field.key]"
        :maxlength="field.max"
        :inputmode="field.control === 'integer' ? 'numeric' : 'text'"
        :rules="[() => check(field)]"
      />
    </v-col>
    <v-col v-if="kind === 'bonds'" cols="12" md="6"
      ><v-text-field readonly :label="messages.pledge.count" :model-value="bondCount(values)"
    /></v-col>
    <v-col v-if="kind === 'shares'" cols="12" md="6"
      ><v-text-field readonly :label="m.mortgagePricePerShare" :model-value="money(mortgage(Number(values.pricePerShare), rate ?? NaN))"
    /></v-col>
  </template>
</template>
