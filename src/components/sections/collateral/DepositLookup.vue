<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { messages } from '@/messages';
import { depositAccount, type DepositAccount } from '@/services/modules/depositCollateral';
import { money } from '@/services/modules/loanCollateral';
import { formatPersianDate } from '@/forms/persianDate';
import FormNotice from '@/components/common/FormNotice.vue';
const account = defineModel<DepositAccount>();
const m = messages.specialist;
const number = ref(''),
  error = ref(''),
  loading = ref(false);
let request: AbortController | undefined;
function change(value: string | null) {
  request?.abort();
  number.value = value ?? '';
  error.value = '';
  loading.value = false;
  account.value = undefined;
}
onBeforeUnmount(() => request?.abort());
async function find() {
  if (loading.value) return;
  change(number.value);
  const controller = (request = new AbortController());
  loading.value = true;
  try {
    const result = await depositAccount(number.value, controller.signal);
    if (!controller.signal.aborted) account.value = result;
  } catch (e) {
    if (!controller.signal.aborted)
      error.value = e instanceof Error && [m.badAccount, m.badCurrency].includes(e.message) ? e.message : messages.approval.fetchFailed;
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}
</script>
<template>
  <v-col cols="12" md="6"
    ><v-text-field
      :label="m.account"
      :model-value="number"
      clearable
      :rules="[() => !!account || m.lookup]"
      @update:model-value="change"
      @keydown.enter.prevent="find"
  /></v-col>
  <v-col cols="auto"
    ><v-btn color="primary" type="button" :loading="loading" @click="find">{{ m.lookup }}</v-btn></v-col
  >
  <v-col v-if="error" cols="12"
    ><FormNotice type="error">{{ error }}</FormNotice></v-col
  >
  <template v-if="account">
    <v-col cols="12"
      ><FormNotice type="info">{{ m.warning }}</FormNotice></v-col
    >
    <v-col cols="12" md="4"><v-text-field readonly :label="m.holder" :model-value="account.ownerName" /></v-col>
    <v-col cols="12" md="4"><v-text-field readonly :label="m.opened" :model-value="formatPersianDate(account.opened)" /></v-col>
    <v-col cols="12" md="4"><v-text-field readonly :label="m.maturity" :model-value="formatPersianDate(account.maturity)" /></v-col>
    <v-col cols="12" md="4"><v-text-field readonly :label="m.balance" :model-value="money(account.balance)" /></v-col>
    <v-col cols="12" md="4"><v-text-field readonly :label="m.blocked" :model-value="money(account.blocked)" /></v-col>
    <v-col cols="12" md="4"><v-text-field readonly :label="m.available" :model-value="money(account.available)" /></v-col>
    <v-col cols="12" v-if="account.history.length">
      <v-expansion-panels
        ><v-expansion-panel :title="m.history"
          ><v-expansion-panel-text>
            <v-table density="compact" height="210" fixed-header>
              <thead>
                <tr>
                  <th>{{ m.letter }}</th>
                  <th>{{ m.blockedDate }}</th>
                  <th>{{ m.blockedAmount }}</th>
                  <th>{{ messages.pledge.description }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in account.history" :key="index">
                  <td>{{ row.letterNumber }}</td>
                  <td>{{ formatPersianDate(row.actionDate) }}</td>
                  <td>{{ money(row.amount) }}</td>
                  <td>{{ row.narrative }}</td>
                </tr>
              </tbody>
            </v-table></v-expansion-panel-text
          ></v-expansion-panel
        ></v-expansion-panels
      >
    </v-col>
    <v-col cols="12" md="6"><v-text-field readonly :label="m.blockedDate" :model-value="formatPersianDate(account.businessDay)" /></v-col>
  </template>
</template>
