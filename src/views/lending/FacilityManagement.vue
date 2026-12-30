<script setup lang="ts">
import { computed } from 'vue';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { AtlasTable, type Header } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { messages } from '@/messages';
import { PAGE_SIZE } from '@/config/pagination';
import { facilityListUrl, facilityTableClient, saveFacility, type Facility } from '@/services/modules/facility';
import { tableSubmit } from '@/forms';
import FacilityDialog from '@/components/sections/lending/FacilityDialog.vue';
import FacilityFilter from '@/components/sections/lending/FacilityFilter.vue';
import { ranges, factoringFields } from '@/components/sections/lending/facilityModel';
const m = messages.lending;
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
const headers: Header[] = [
  { key: 'facilityCode', title: m.code, sortable: false },
  { key: 'title', title: m.title, sortable: false },
  {
    key: 'contractDescription',
    title: m.contract,
    sortable: false,
    formatter: (value, row) => String(value || row.contractCode || messages.common.unknown)
  },
  { key: 'currencyCode', title: m.currency, sortable: false }
];
function editor(mode: 'create' | 'edit' | 'view') {
  return { component: FacilityDialog, title: m[mode], size: 'xl' as const, props: { mode } };
}
const createForm = editor('create'),
  editForm = editor('edit'),
  viewForm = editor('view');
const submitHandler = tableSubmit(
  async (payload, context) => {
    const data = payload as Facility;
    if (!data?.title || !data.contractId || (context.action === 'edit' && !data.facilityCode)) return false;
    return !!(await saveFacility(data, context.action === 'edit'));
  },
  [
    'title',
    'contractId',
    'startDate',
    'endDate',
    'subLedgerId',
    'economicSectionId',
    'regionId',
    'currencyCode',
    'financialProfileId',
    'connectedAccountTypeIdList',
    'contractFormTypeIdList',
    'amountMin',
    'amountMax',
    'penaltyCalculationBaseId',
    'loanInterestModelId',
    'commissionCalculationMethodId',
    'commissionReceiptMethodId',
    'minRatioOfAdvancePayFor',
    'discountFactorRate',
    'notReceiptCommission',
    'fieldBankShareInterestPercent',
    'interestCalculationMethodIdList',
    ...factoringFields.map((f) => f.key),
    ...ranges.flatMap((range) => [...range.keys])
  ],
  m.failed
);
</script>
<template>
  <BaseBreadcrumb :title="m.manage" :breadcrumbs="breadcrumbs" />
  <AtlasTable
    :headers="headers"
    :api-resource="facilityListUrl"
    :axios-instance="facilityTableClient"
    :create-form="createForm"
    :edit-form="editForm"
    :view-form="viewForm"
    :submit-handler="submitHandler"
    :filter-form="{ component: FacilityFilter, title: m.search, size: 'md' }"
    :actions="['create', 'filter', 'edit', 'view']"
    unique-key="facilityCode"
    :page-size="PAGE_SIZE"
    data-mode="server"
    :auto-fetch="true"
    show-pagination
    show-refresh-button
    :height="550"
  />
</template>
