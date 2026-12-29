<template>
  <div class="lookup-field">
    <v-text-field
      :model-value="displayValue"
      :label="label"
      :placeholder="placeholder"
      :disabled="disabled"
      :density="density"
      :variant="variant"
      :clearable="clearable"
      readonly
      @click="openDrawer"
      @click:clear="clearSelection"
      :append-inner-icon="icons.magnify"
      icon-color="primary"
    />

    <Transition name="lookup-drawer">
      <div v-if="drawer" class="lookup-drawer-shell">
        <v-navigation-drawer v-model="drawer" location="right" temporary :width="drawerWidth" rail-width="50">
          <div class="drawer-layout">
            <div class="drawer-sidebar">
              <v-btn icon variant="tonal" @click="closeDrawer" color="secondary" class="close-btn">
                <v-icon :icon="icons.arrowRight" color="secondary" size="large" />
              </v-btn>
            </div>

            <div class="drawer-main">
              <div>
                <AtlasTable
                  :title="props.title"
                  ref="dataTableRef"
                  :headers="props.header"
                  :key="props.apiUrl"
                  data-mode="server"
                  :api-resource="props.apiUrl"
                  :auto-fetch="false"
                  :show-pagination="true"
                  :height="tableHeight"
                  v-bind="transport"
                  inlineFilter
                  :uniqueKey="props.uniqueKey"
                  selectable
                  @selection-change="onSelectionChange"
                >
                  <template #inline-filter-actions="{ resetFilter, hasActiveFilters }">
                    <div class="d-flex ga-2">
                      <v-btn color="primary" variant="flat" @click="applyFilter">{{ messages.common.search }}</v-btn>
                      <v-btn :disabled="pendingSelection.length === 0" color="success" variant="flat" @click="confirmSelection">{{
                        messages.common.select
                      }}</v-btn>
                      <v-btn v-if="hasActiveFilters" color="error" variant="text" @click="resetFilter">{{ messages.common.clear }}</v-btn>
                    </div>
                  </template>
                </AtlasTable>
              </div>
            </div>
          </div>
        </v-navigation-drawer>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts" generic="TRow extends object = Record<string, unknown>">
import { shallowRef, ref, computed, watch } from 'vue';
import { messages } from '@/messages';
import { useDisplay } from 'vuetify';
import { icons } from '@/plugins/mdi-icon';
import { CustomDataTable as AtlasTable, type Header } from '@amirjalili1374/ui-kit';
import { useTableTransport } from '@/app/tableClient';

const transport = useTableTransport();

// The lookup table renders these as column headers, so they follow UI Kit's
// `Header` contract (title + key) plus the lookup-specific `searchable` flag.
type HeaderItem = Header & { searchable?: boolean };

interface Props {
  modelValue?: TRow | null;
  label?: string;
  title?: string;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  density?: 'comfortable';
  variant?: 'outlined';
  valueField?: string;
  apiUrl: string;
  header: HeaderItem[];
  displayField?: string;
  uniqueKey?: string;
}

const props = withDefaults(defineProps<Props>(), {
  label: '',
  placeholder: '',
  apiUrl: '',
  disabled: false,
  clearable: true,
  density: 'comfortable',
  variant: 'outlined',
  displayField: 'title',
  title: '',
  valueField: '',
  uniqueKey: 'id'
});

const emit = defineEmits<{
  'update:modelValue': [value: TRow | null];
  change: [value: TRow | null];
}>();

const drawer = ref(false);
const { width: viewportWidth, height: viewportHeight } = useDisplay();
const drawerWidth = computed(() => Math.min(viewportWidth.value, 1450));
const tableHeight = computed(() => Math.max(320, viewportHeight.value - 190));
const dataTableRef = ref();

const pendingSelection = shallowRef<TRow[]>([]);

const displayValue = computed(() => {
  if (!props.modelValue) return '';
  return (props.modelValue as Record<string, unknown>)[props.displayField] ?? '';
});

const openDrawer = () => {
  if (props.disabled) return;
  pendingSelection.value = [];
  drawer.value = true;
};

const closeDrawer = () => {
  drawer.value = false;
};

function buildCriteria(filters: Record<string, unknown>) {
  const criteria: Record<string, unknown> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      criteria[`${key}.equals`] = value;
    }
  });

  return criteria;
}

const confirmSelection = () => {
  const item = pendingSelection.value?.[0] ?? null;
  emit('update:modelValue', item);
  emit('change', item);
  closeDrawer();
};

const clearSelection = () => {
  pendingSelection.value = [];
  emit('update:modelValue', null);
  emit('change', null);
};

// The previously published table binds its client at mount. Reset the unconfirmed draft as well.
watch(
  () => props.apiUrl,
  () => {
    pendingSelection.value = [];
  }
);
const onSelectionChange = (items: object[]) => {
  // The table returns rows from the same API as the lookup model.
  pendingSelection.value = items as TRow[];
};

const applyFilter = async () => {
  const filters = dataTableRef.value?.getFilters?.() || {};
  const criteria = buildCriteria(filters);
  dataTableRef.value?.setCriteria?.(criteria);
  await dataTableRef.value?.fetchData?.();
};

defineExpose({ openDrawer, closeDrawer });
</script>

<style scoped src="@/components/common/LookupField.css"></style>
