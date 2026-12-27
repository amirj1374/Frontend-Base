<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { BaseBreadcrumb, CustomDataTableV2, type Header } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import { normalizeAppError } from '@/errors/appError';
import { extractServerValidationErrors, type ServerFieldErrors } from '@/forms/serverErrors';
import { addCollateralGroup, getCollateralGroups, type CollateralGroupRow } from '@/services/modules/collateral';
import CollateralGroupForm from '@/components/sections/collateral/CollateralGroupForm.vue';

const rows = ref<CollateralGroupRow[]>([]);
const loading = ref(false);
const saving = ref(false);
const loadError = ref(false);
const saveError = ref('');
const fieldErrors = ref<ServerFieldErrors>({});
const table = ref<{ closeDialog: () => void } | null>(null);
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
  { title: messages.collateral.group, key: 'collateralGroupTypeName' }
];
const tableRows = computed(() =>
  rows.value.map((row, index) => ({
    ...row,
    rowKey: `${row.collateralTypeId}-${row.collateralGroupTypeId ?? 'none'}-${index}`,
    collateralGroupTypeName: row.collateralGroupTypeName || messages.common.unknown
  }))
);
const formProps = computed(() => ({ rows: rows.value, loading: saving.value, fieldErrors: fieldErrors.value, formError: saveError.value }));
async function loadRows() {
  if (loading.value) return;
  loading.value = true;
  loadError.value = false;
  try {
    rows.value = await getCollateralGroups();
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
}
async function save(value: unknown) {
  if (!value || typeof value !== 'object' || !('collateralTypeId' in value) || !('collateralGroupTypeId' in value)) return;
  const payload = value as { collateralTypeId: number; collateralGroupTypeId: number };
  if (saving.value) return;
  saving.value = true;
  saveError.value = '';
  fieldErrors.value = {};
  try {
    if (!(await addCollateralGroup(payload.collateralTypeId, payload.collateralGroupTypeId))) {
      saveError.value = messages.collateral.saveError;
      return;
    }
    table.value?.closeDialog();
    await loadRows();
  } catch (error) {
    const normalized = normalizeAppError(error);
    if (normalized.kind === 'validation') {
      const validation = extractServerValidationErrors(normalized.details);
      fieldErrors.value = validation.fields;
      saveError.value = validation.form[0] ?? (Object.keys(validation.fields).length ? '' : messages.collateral.saveError);
    } else saveError.value = normalized.message || messages.collateral.saveError;
  } finally {
    saving.value = false;
  }
}
onMounted(loadRows);
</script>

<template>
  <BaseBreadcrumb :title="messages.collateral.title" :breadcrumbs="breadcrumbs" />
  <v-btn :loading="loading" @click="loadRows">{{ messages.collateral.refresh }}</v-btn>
  <v-alert v-if="loadError" type="error" variant="tonal">{{ messages.collateral.loadError }}</v-alert>
  <CustomDataTableV2
    ref="table"
    api-resource=""
    :headers="headers"
    :items="tableRows"
    :auto-fetch="false"
    :show-pagination="false"
    :actions="['create']"
    :form-component="CollateralGroupForm"
    :form-props="formProps"
    form-owns-submit
    :form-submitting="saving"
    unique-key="rowKey"
    :height="320"
    @form-open="
      fieldErrors = {};
      saveError = '';
    "
    @form-submit="save"
  />
</template>
