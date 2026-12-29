<script setup lang="ts">
import { computed } from 'vue';
import { PAGE_SIZE } from '@/config/pagination';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { AtlasTable, type Header } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { collateralListUrl } from '@/services/modules/collateral';
import { useCollateralTable } from './useCollateralTable';
import CollateralGroupForm from '@/components/sections/collateral/CollateralGroupForm.vue';

const createForm = { component: CollateralGroupForm, title: messages.collateral.createTitle, size: 'md' as const };
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
const headers: Header[] = [
  { title: messages.collateral.type, key: 'collateralTypeName' },
  { title: messages.collateral.code, key: 'collateralTypeCode' },
  { title: messages.collateral.group, key: 'collateralGroupTypeName', formatter: (value) => String(value || messages.common.unknown) }
];
const { responseMapper, formProps, submitHandler } = useCollateralTable();
function rowKey(row: Record<string, unknown>) {
  return `${row.collateralTypeId}-${row.collateralGroupTypeId ?? 'none'}`;
}
</script>

<template>
  <BaseBreadcrumb :title="messages.collateral.title" :breadcrumbs="breadcrumbs" />
  <AtlasTable
    :api-resource="collateralListUrl"
    :headers="headers"
    :response-mapper="responseMapper"
    :create-form="createForm"
    :form-props="formProps"
    :submit-handler="submitHandler"
    show-refresh-button
    data-mode="server"
    show-pagination
    :auto-fetch="true"
    :page-size="PAGE_SIZE"
    :actions="['create']"
    :unique-key="rowKey"
    :height="550"
  />
</template>
