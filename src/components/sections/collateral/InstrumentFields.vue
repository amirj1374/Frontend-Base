<script setup lang="ts">
import { computed } from 'vue';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';
import { decimal, required } from '@/forms/facility';
import { asNumber } from '@/services/modules/approval';
import { sheets, type Instrument } from '@/services/modules/loanCollateral';
import PersianDateField from '@/components/common/PersianDateField.vue';
defineProps<{ kind: 'note' | 'contract' }>();
const fields = defineModel<Instrument>({ required: true });
const m = messages.pledge;
const terms = ['years', 'months', 'days'] as const;
const count = computed(() => sheets(fields.value));
const customizer = useCustomizerStore();
</script>
<template>
  <template v-if="kind === 'contract'">
    <v-col cols="12" sm="6"><v-text-field v-model="fields.number" :label="m.contractNumber" :rules="[required]" /></v-col>
    <v-col cols="12" sm="6"
      ><PersianDateField
        :model-value="fields.date || undefined"
        :label="m.contractDate"
        :rules="[required]"
        @update:model-value="fields.date = typeof $event === 'string' ? $event : ''"
    /></v-col>
    <v-col cols="12"><v-text-field v-model="fields.subject" :label="m.subject" :rules="[required]" /></v-col>
    <v-col v-for="name in terms" :key="name" cols="12" sm="4"
      ><v-text-field v-model="fields[name]" :label="m[name]" inputmode="numeric" :rules="[decimal(0)]"
    /></v-col>
  </template>
  <template v-else>
    <v-col cols="12" sm="6"><v-text-field v-model="fields.letter" :label="m.letter" :rules="[required]" /></v-col>
    <v-col cols="12" sm="6"
      ><v-text-field v-model="fields.series" :label="m.series" inputmode="numeric" :rules="[required, decimal(0, 2147483647)]"
    /></v-col>
    <v-col cols="12" sm="4"
      ><v-text-field v-model="fields.first" :label="m.first" maxlength="6" inputmode="numeric" :rules="[required, decimal(0)]"
    /></v-col>
    <v-col cols="12" sm="4"
      ><v-text-field
        v-model="fields.last"
        :label="m.last"
        maxlength="6"
        inputmode="numeric"
        :rules="[required, decimal(0), () => !!count || m.badRange]"
    /></v-col>
    <v-col cols="12" sm="4"><v-text-field readonly :model-value="count" :label="m.count" /></v-col>
    <v-col cols="12" sm="6"
      ><MoneyInput
        v-model="fields.price"
        :variant="customizer.textFieldVariant"
        :label="m.price"
        :rules="[required, () => (!!asNumber(fields.price) && Number(fields.price) <= 999999999999999) || m.positive]"
    /></v-col>
    <v-col cols="12" sm="6"
      ><v-select
        v-model="fields.demand"
        :items="[
          { title: m.demand, value: true },
          { title: m.dated, value: false }
        ]"
        :label="m.payment"
        :rules="[() => typeof fields.demand === 'boolean' || m.choose]"
    /></v-col>
  </template>
</template>
