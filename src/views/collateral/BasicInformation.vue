<script setup lang="ts">
import { computed, ref } from 'vue';
import { BaseBreadcrumb, CustomDataTable as AtlasTable, type Header } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { collateralListUrl } from '@/services/modules/collateral';
import { useCollateralTable } from './useCollateralTable';
import { tableEditors } from '@/forms/tableCompatibility';
import CollateralGroupForm from '@/components/sections/collateral/CollateralGroupForm.vue';

const editor = tableEditors(CollateralGroupForm, messages.collateral.createTitle);
const table = ref<InstanceType<typeof AtlasTable> | null>(null);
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
const { bindings, retry } = useCollateralTable(table);
function rowKey(row: Record<string, unknown>) {
  return `${row.collateralTypeId}-${row.collateralGroupTypeId ?? 'none'}`;
}
</script>

<template>
  <BaseBreadcrumb :title="messages.collateral.title" :breadcrumbs="breadcrumbs" />
  <v-alert v-if="retry?.failed" type="warning" variant="tonal" class="mb-4"
    >{{ messages.collateral.refreshFailed }}
    <v-btn data-test="retry-list" :loading="retry.loading" @click="retry.refresh">{{ messages.common.retry }}</v-btn></v-alert
  >
  <AtlasTable
    ref="table"
    :api-resource="collateralListUrl"
    :headers="headers"
    v-bind="{ ...bindings, ...editor }"
    show-refresh-button
    data-mode="server"
    show-pagination
    :auto-fetch="true"
    :page-size="25"
    :actions="['create']"
    :unique-key="rowKey"
    :height="550"
  />
</template>
