<template>
  <div class="lookup-field">
    <v-text-field
      :model-value="displayValue"
      :label="label"
      :rules="rules"
      :error-messages="errorMessages"
      :placeholder="placeholder"
      :disabled="disabled"
      :density="density"
      :variant="variant"
      :clearable="clearable"
      readonly
      @click="openDrawer"
      @keydown.enter.prevent="openDrawer"
      @click:append-inner="openDrawer"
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
                <div v-if="browseOnly" class="d-flex align-center justify-space-between mb-3">
                  <h3 class="text-subtitle-1">{{ title }}</h3>
                  <v-btn :disabled="!candidate" color="primary" @click="confirmSelection">{{ messages.common.select }}</v-btn>
                </div>
                <AtlasTable
                  :title="props.title"
                  ref="dataTableRef"
                  :headers="props.header"
                  :key="props.apiUrl"
                  data-mode="server"
                  :page-size="PAGE_SIZE"
                  :api-resource="props.apiUrl"
                  :axios-instance="client"
                  :auto-fetch="browseOnly"
                  :multi-select="false"
                  :show-pagination="true"
                  :height="tableHeight"
                  :inline-filter="!browseOnly"
                  :filter-adapter="buildCriteria"
                  :uniqueKey="props.uniqueKey"
                  selectable
                  @read-start="discardDraft"
                  @page-loaded="discardDraft"
                  @read-error="discardDraft"
                  @selection-change="onSelectionChange"
                >
                  <template #inline-filter-actions="{ applyFilter, resetFilter, hasActiveFilters }">
                    <div class="d-flex ga-2">
                      <v-btn color="primary" variant="flat" @click="runSearch(applyFilter)">{{ messages.common.search }}</v-btn>
                      <v-btn :disabled="!candidate" color="success" variant="flat" @click="confirmSelection">{{
                        messages.common.select
                      }}</v-btn>
                      <v-btn v-if="hasActiveFilters" color="error" variant="text" @click="runSearch(resetFilter)">{{
                        messages.common.clear
                      }}</v-btn>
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
import type { AxiosInstance } from 'axios';
import { PAGE_SIZE } from '@/config/pagination';
import { shallowRef, ref, computed, watch } from 'vue';
import { messages } from '@/messages';
import { useDisplay } from 'vuetify';
import { icons } from '@/plugins/mdi-icon';
import { AtlasTable, type Header } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';

// The lookup table renders these as column headers, so they follow UI Kit's
// `Header` contract (title + key) plus the lookup-specific `searchable` flag.
type HeaderItem = Header & { searchable?: boolean };

interface Props {
  modelValue?: TRow | null;
  label?: string;
  rules?: Array<(value: unknown) => boolean | string>;
  errorMessages?: readonly string[];
  title?: string;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  density?: 'comfortable';
  variant?: 'outlined';
  valueField?: string;
  apiUrl: string;
  client?: AxiosInstance;
  browseOnly?: boolean;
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
const dataTableRef = ref<InstanceType<typeof AtlasTable> | null>(null);

const pendingSelection = shallowRef<TRow[]>([]);
const candidate = computed(() => {
  const [row] = pendingSelection.value;
  return pendingSelection.value.length !== 1 || !row
    ? undefined
    : dataTableRef.value?.getItems().some((item) => item === row)
      ? row
      : undefined;
});

function discardDraft() {
  pendingSelection.value = [];
  dataTableRef.value?.clearSelection();
}

function runSearch(action: () => void) {
  discardDraft();
  action();
}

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
  const item = candidate.value;
  if (!item || props.disabled || !drawer.value) return;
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
  () => [props.apiUrl, props.client, props.disabled] as const,
  ([, client, disabled], [, previous]) => {
    pendingSelection.value = [];
    if (disabled || client !== previous) closeDrawer();
  }
);
const onSelectionChange = (items: object[]) => {
  // The table returns rows from the same API as the lookup model.
  pendingSelection.value = items as TRow[];
};

defineExpose({ openDrawer, closeDrawer });
</script>

<style scoped src="@/components/common/LookupField.css"></style>
