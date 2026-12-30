<script setup lang="ts">
import { computed, shallowRef, ref, watch } from 'vue';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';

import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';
import CustomerLookup from '@/components/sections/lending/approval/CustomerLookup.vue';
import type { Customer } from '@/services/modules/approval';
import { customerInquiries, customerInquiryClient, inquirySymbol, type CustomerInquiryKind } from '@/services/modules/customerInquiry';
import { inquiryHeaders } from '@/components/sections/lending/customerInquiryFields';
import CustomerInquiry from '@/components/sections/lending/CustomerInquiry.vue';
import { PAGE_SIZE } from '@/config/pagination';
const props = defineProps<{ kind: CustomerInquiryKind }>();
const m = messages.customerInquiry;
const customer = ref<Customer | null>(null);
const code = ref('');
const options = computed(() => customerInquiries[props.kind]);
const headers = computed(() => inquiryHeaders(props.kind));
const table = shallowRef<ReturnType<typeof customerInquiryClient>>();
const revision = ref(0);
const viewForm = { component: CustomerInquiry, title: m.details, size: 'lg' as const };
watch(
  () => props.kind,
  () => {
    customer.value = null;
    code.value = '';
  },
  { flush: 'sync' }
);
watch(
  [customer, code, () => props.kind],
  () => {
    table.value = undefined;
  },
  { flush: 'sync' }
);
function validCode(value: string | null) {
  return !!inquirySymbol(value) || (props.kind === 'guarantees' && !value?.trim());
}
function search() {
  if (!customer.value || !validCode(code.value)) return;
  table.value = customerInquiryClient(props.kind, customer.value.externalRef, code.value);
  revision.value++;
}
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
</script>
<template>
  <BaseBreadcrumb :title="m[kind]" :breadcrumbs="breadcrumbs" />
  <AppForm :key="kind" hide-actions @submit="search">
    <FormSection id="customer" :title="messages.approval.customer">
      <CustomerLookup v-model="customer" owner-lookup />
      <v-row align="start" dense>
        <v-col cols="12" sm="8" md="6">
          <v-text-field
            v-model="code"
            :label="m[options.key]"
            :hint="kind === 'obligations' ? m.obligationHint : m.guaranteeHint"
            persistent-hint
            :rules="[(value: string) => validCode(value) || m.invalidType]"
            @keydown.enter.prevent="search"
          />
        </v-col>
        <v-col cols="auto" class="pt-3">
          <v-btn type="button" color="primary" :disabled="!customer || !validCode(code)" @click="search">{{ m.search }}</v-btn>
        </v-col>
      </v-row>
    </FormSection>
  </AppForm>
  <AtlasTable
    v-if="table"
    :key="revision"
    :headers="headers"
    :api-resource="options.url"
    :axios-instance="table"
    :actions="['view']"
    :view-form="viewForm"
    unique-key="rowKey"
    :page-size="PAGE_SIZE"
    data-mode="server"
    :auto-fetch="true"
    show-pagination
    show-refresh-button
    :height="480"
  />
</template>
