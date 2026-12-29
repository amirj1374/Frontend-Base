<script setup lang="ts">
import { ref, computed } from 'vue';
import axios from 'axios';
import { AtlasTable, type Header } from '@amirjalili1374/ui-kit/table';
import { type FormPresentation } from '@amirjalili1374/ui-kit/forms';
import '@amirjalili1374/ui-kit/styles/table.css';
import { messages } from '@/messages';
import { normalizeDigits } from '@/forms';
import CreateForm from './CreateForm.vue';
import EditForm from './EditForm.vue';
import FilterForm from './FilterForm.vue';
import ViewForm from './ViewForm.vue';

const text = messages.showcase;
const labels = text.atlas;
const layouts: FormPresentation[] = ['continuous', 'accordion', 'tabs', 'stepper'];
const presentation = ref<FormPresentation>('continuous');
const headers: Header[] = [
  { key: 'title', title: text.tableName },
  { key: 'amount', title: text.tableAmount, type: 'money' },
  { key: 'status', title: text.status }
];
const forms = computed(() => {
  const props = { presentation: presentation.value };
  return {
    createForm: { component: CreateForm, title: labels.create, props },
    editForm: { component: EditForm, title: labels.edit, props },
    filterForm: { component: FilterForm, title: labels.filter, props },
    viewForm: { component: ViewForm, title: labels.view, props }
  };
});

// A per-mount fixture. Only the table's injected adapter reads and writes this list.
let rows = [
  { id: 1, title: text.sampleRowOne, amount: 0, status: text.active, description: '' },
  { id: 2, title: text.sampleRowTwo, amount: 1250000, status: text.inactive, description: '' }
];
let nextId = 3;
const applied = ref('');
const client = axios.create({
  adapter: async (config) => {
    let data;
    if (config.method === 'get') {
      const { title, status } = config.params;
      applied.value = [title, status].filter(Boolean).join(' · ');
      data = rows.filter((row) => (!title || row.title.includes(title)) && (!status || row.status === status));
    } else if (config.method === 'post' || config.method === 'put') {
      const draft = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      const record = { ...draft, title: draft.title.trim(), amount: Number(normalizeDigits(String(draft.amount))) };
      if (config.method === 'post') rows = [...rows, { ...record, id: nextId++ }];
      else rows = rows.map((row) => (row.id === record.id ? record : row));
    }
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  }
});
</script>
<template>
  <section data-test="atlas-example">
    <p class="mb-3 text-body-2">{{ labels.help }}</p>
    <div class="d-flex align-center flex-wrap ga-2 mb-4" role="group" :aria-label="labels.layout">
      <strong>{{ labels.layout }}</strong>
      <v-btn
        v-for="layout in layouts"
        :key="layout"
        :data-layout="layout"
        :aria-pressed="presentation === layout"
        :variant="presentation === layout ? 'flat' : 'tonal'"
        color="primary"
        @click="presentation = layout"
        >{{ labels[layout] }}</v-btn
      >
    </div>
    <p v-if="applied" class="mb-2" role="status">{{ labels.applied }} · {{ applied }}</p>
    <AtlasTable
      v-bind="forms"
      api-resource="/showcase/atlas"
      :axios-instance="client"
      :headers="headers"
      :actions="['create', 'filter', 'edit', 'view']"
      :height="320"
      data-mode="client"
      :auto-fetch="true"
    />
  </section>
</template>
