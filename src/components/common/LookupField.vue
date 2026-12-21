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
                <CustomDataTable
                  :title="props.title"
                  ref="dataTableRef"
                  :headers="props.header"
                  :api-resource="props.apiUrl"
                  :auto-fetch="false"
                  :show-pagination="true"
                  :height="tableHeight"
                  :axiosInstance="localAxiosInstance"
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
                </CustomDataTable>
              </div>
            </div>
          </div>
        </v-navigation-drawer>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { messages } from '@/messages';
import { useDisplay } from 'vuetify';
import { icons } from '@/plugins/mdi-icon';
import { CustomDataTable, type Header } from '@amirjalili1374/ui-kit';
import axiosInstance from '@/services/axiosInstance';

const localAxiosInstance = axiosInstance;

// The lookup table renders these as column headers, so they follow UI Kit's
// `Header` contract (title + key) plus the lookup-specific `searchable` flag.
type HeaderItem = Header & { searchable?: boolean };

interface Props {
  modelValue?: any;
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
  'update:modelValue': [value: any];
  change: [value: any];
}>();

const drawer = ref(false);
const { width: viewportWidth, height: viewportHeight } = useDisplay();
const drawerWidth = computed(() => Math.min(viewportWidth.value, 1450));
const tableHeight = computed(() => Math.max(320, viewportHeight.value - 190));
const dataTableRef = ref();
const selectedValue = ref(props.modelValue);
const pendingSelection = ref<any[]>([]);

const displayValue = computed(() => {
  if (!props.modelValue) return '';
  return props.modelValue[props.displayField] ?? '';
});

const openDrawer = () => {
  if (props.disabled) return;
  pendingSelection.value = [];
  drawer.value = true;
};

const closeDrawer = () => {
  drawer.value = false;
};

function buildCriteria(filters: Record<string, any>) {
  const criteria: Record<string, any> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      criteria[`${key}.equals`] = value;
    }
  });

  return criteria;
}

const confirmSelection = () => {
  const item = pendingSelection.value?.[0] ?? null;
  selectedValue.value = item;
  emit('update:modelValue', item);
  emit('change', item);
  closeDrawer();
};

const clearSelection = () => {
  selectedValue.value = null;
  pendingSelection.value = [];
  emit('update:modelValue', null);
  emit('change', null);
};

const onSelectionChange = (items: any[]) => {
  pendingSelection.value = items;
};

const applyFilter = async () => {
  const filters = dataTableRef.value?.getFilters?.() || {};
  const criteria = buildCriteria(filters);
  dataTableRef.value?.setCriteria?.(criteria);
  await dataTableRef.value?.fetchData?.();
};

watch(
  () => props.modelValue,
  (val) => {
    selectedValue.value = val;
  },
  { immediate: true }
);

defineExpose({ openDrawer, closeDrawer });
</script>

<style scoped>
.lookup-field {
  width: 100%;
}

.lookup-drawer-shell {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 2400;
  pointer-events: none;
}

:deep(.lookup-drawer-shell .v-navigation-drawer) {
  height: 100% !important;
  pointer-events: auto;
}

.v-navigation-drawer--temporary {
  right: 0 !important;
  height: 100% !important;
  top: 0 !important;
  transition: transform 0.4s ease-in-out !important;
}

.drawer-layout {
  display: flex;
  height: 100%;
  flex-direction: row-reverse;
}

.drawer-sidebar {
  width: 3%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 5px;
}

.drawer-main {
  width: 100%;
  height: 100%;
  padding: 10px 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

@media (max-width: 600px) {
  :deep(.lookup-drawer-shell .v-navigation-drawer) {
    width: 100vw !important;
    max-width: 100vw !important;
  }

  .drawer-layout {
    position: relative;
    display: block;
    width: 100%;
  }

  .drawer-main {
    width: 100%;
    padding: 10px 8px;
    overflow-x: hidden;
  }

  .drawer-sidebar {
    position: absolute;
    inset-block-start: 12px;
    inset-inline-start: 8px;
    width: 40px;
    min-width: 40px;
    height: 40px;
    margin: 0;
    z-index: 5;
  }

  .close-btn {
    width: 40px !important;
    height: 40px !important;
    margin: 0;
  }

  .drawer-main > div,
  :deep(.data-table-container) {
    width: 100%;
    max-width: 100%;
  }

  :deep(.lookup-inline-filter .v-row) {
    display: flex;
    flex-direction: column;
    margin: 0 !important;
  }

  :deep(.lookup-inline-filter .v-col) {
    flex: 0 0 100% !important;
    width: 100% !important;
    max-width: 100% !important;
    padding: 3px 0 !important;
  }

  :deep(.lookup-inline-filter .d-flex) {
    width: 100%;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 6px !important;
  }

  :deep(.lookup-inline-filter .v-field),
  :deep(.lookup-inline-filter .v-input) {
    width: 100%;
    min-width: 0;
  }
}

.lookup-drawer-enter-active,
.lookup-drawer-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.3s ease;
}

.lookup-drawer-enter-from,
.lookup-drawer-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.close-btn {
  margin: auto;
}

:deep(.data-table-container) {
  height: auto !important;
  min-height: 0 !important;
}
</style>
