<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { mdiPlus } from '@mdi/js';
import { MoneyInput } from '@amirjalili1374/ui-kit/inputs';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { messages } from '@/messages';
import { rules } from '@/forms';
import { required } from '@/forms/facility';
import { asNumber } from '@/services/modules/approval';
import { emptyLine, goodsTotal, lineTotal, type Goods } from '@/services/modules/approvalGoods';
import FormNotice from '@/components/common/FormNotice.vue';
const data = defineModel<Goods>({ required: true });
const props = defineProps<{ amount?: number }>();
const m = messages.registration;
const customizer = useCustomizerStore();
const total = computed(() => goodsTotal(data.value));
const remaining = computed(() => (props.amount ?? 0) - total.value);
const rowKeys = new WeakMap<object, symbol>();
function key(row: object) {
  if (!rowKeys.has(row)) rowKeys.set(row, Symbol());
  return rowKeys.get(row);
}
const rows = ref<HTMLElement>();
async function add() {
  data.value.rows.unshift(emptyLine());
  await nextTick();
  rows.value?.querySelector('input')?.focus();
}
const positive = (v: unknown) => !!asNumber(v) || m.positive;
const validAmount = (n?: number) => () => positive(n);
const requiredText = (v: unknown) => required(String(v ?? '').trim());
</script>
<template>
  <div class="d-flex flex-wrap justify-space-between align-center ga-3 mb-4">
    <v-radio-group v-model="data.list" inline hide-details>
      <v-radio :value="true" :label="m.goodsList" /><v-radio :value="false" :label="m.other" />
    </v-radio-group>
    <v-btn v-if="data.list" color="primary" :prepend-icon="'svg:' + mdiPlus" @click="add">{{ m.addGoods }}</v-btn>
  </div>
  <div v-if="data.list" ref="rows">
    <v-sheet v-for="(row, i) in data.rows" :key="key(row)" border rounded="lg" class="pa-4 mb-3">
      <v-row dense>
        <v-col cols="12" md="4"><v-text-field v-model="row.goodsType" :rules="[requiredText]" :label="m.item" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model="row.unit" inputmode="numeric" :label="m.unit" :rules="[required, positive]" /></v-col>
        <v-col cols="6" md="2"
          ><v-text-field v-model="row.count" inputmode="numeric" :label="m.count" :rules="[required, positive]"
        /></v-col>
        <v-col cols="12" md="4"
          ><MoneyInput
            v-model="row.goodsPrice"
            :variant="customizer.textFieldVariant"
            :rules="[required, validAmount(row.goodsPrice)]"
            :label="m.price"
        /></v-col>
        <v-col cols="12" md="7"><v-text-field v-model="row.description" :label="m.goodsDesc" /></v-col>
        <v-col cols="12" md="5" class="d-flex align-center justify-space-between"
          ><span>{{ m.lineAmount }} {{ lineTotal(row).toLocaleString('fa-IR') }}</span>
          <v-btn color="error" variant="text" :disabled="data.rows.length === 1" @click="data.rows.splice(i, 1)">{{
            messages.lending.remove
          }}</v-btn></v-col
        >
      </v-row>
    </v-sheet>
  </div>
  <v-row v-else dense>
    <v-col cols="12" md="8"
      ><v-text-field v-model="data.description" maxlength="500" :label="m.otherDesc" :rules="[requiredText, rules.maxLength(500)]"
    /></v-col>
    <v-col cols="12" md="4"
      ><MoneyInput
        v-model="data.amount"
        :variant="customizer.textFieldVariant"
        :rules="[required, validAmount(data.amount)]"
        :label="m.total"
    /></v-col>
  </v-row>
  <div class="d-flex flex-wrap justify-space-between ga-3 my-3" aria-live="polite">
    <strong>{{ m.total }} {{ total.toLocaleString('fa-IR') }}</strong>
    <span v-if="amount" :class="remaining ? 'text-error' : 'text-success'">{{ m.balance }} {{ remaining.toLocaleString('fa-IR') }}</span>
  </div>
  <FormNotice v-if="amount && remaining && total" type="error">{{ m.goodsMismatch }}</FormNotice>
</template>
