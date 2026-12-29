<script setup lang="ts">
import { computed, ref, defineAsyncComponent } from 'vue';
import axios from 'axios';
import { AtlasTable, type Header } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';
import { messages } from '@/messages';
import { tableSubmit } from '@/forms';
import ExampleEditor from './ExampleEditor.vue';

const AtlasExample = defineAsyncComponent(() => import('./atlas/AtlasExample.vue'));
const text = messages.showcase;
const modes = [
  { title: text.standardEditor, value: 'standard' },
  { title: text.readOnly, value: 'read' },
  { title: text.customEditor, value: 'custom' },
  { title: text.managedEditor, value: 'managed' },
  { title: text.lookup, value: 'lookup' },
  { title: text.atlas.name, value: 'atlas' }
];
const mode = ref('standard');
const selected = ref('');
const headers: Header[] = [
  { title: text.tableName, key: 'title' },
  { title: text.tableAmount, key: 'amount', type: 'money' },
  { title: text.status, key: 'status' }
];
// Fixture only. No requests leave the browser. Real pages use the app HTTP client.
const rows = ref([
  { id: 1, title: text.sampleRowOne, amount: 0, status: text.active },
  { id: 2, title: text.sampleRowTwo, amount: 1250000, status: text.inactive }
]);
let nextId = 3;
const client = axios.create({
  adapter: async (config) => {
    const row = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    if (config.method === 'post') rows.value = [...rows.value, { amount: 0, status: text.active, ...row, id: nextId++ }];
    if (config.method === 'put') rows.value = rows.value.map((item) => (item.id === row.id ? row : item));
    const data =
      config.method === 'get'
        ? { content: rows.value, page: { number: 0, size: 10, totalElements: rows.value.length, totalPages: 1 } }
        : undefined;
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  }
});
const endpoint = '/showcase/items';
const submitHandler = tableSubmit(
  async (payload) => {
    if (!payload || typeof payload !== 'object' || !('title' in payload) || !String(payload.title ?? '').trim()) return false;
    await client.post(endpoint, payload);
    return true;
  },
  ['title'],
  text.sampleSaveFailed
);

const customForm = { component: ExampleEditor, size: 'md' as const };
const editor = computed(() => {
  if (mode.value === 'custom') return { createForm: customForm, editForm: customForm };
  if (mode.value === 'managed') return { createForm: customForm, submitHandler, formProps: { independent: true } };
  return { createForm: { size: 'md' as const }, editForm: { size: 'md' as const } };
});
function select(items: Record<string, unknown>[]) {
  selected.value = String(items[0]?.title ?? '');
}
</script>
<template>
  <!-- A quickly closed picker can lose its anchor before Vuetify measures the enter transform. -->
  <v-select v-model="mode" transition="fade-transition" :label="text.tableMode" :items="modes" @update:model-value="selected = ''" />
  <p v-if="mode === 'lookup' && selected">{{ text.chosenRow }} {{ selected }}</p>
  <AtlasExample v-if="mode === 'atlas'" />
  <AtlasTable
    v-else
    :key="mode"
    :api-resource="endpoint"
    :headers="headers"
    :items="rows"
    data-mode="client"
    :auto-fetch="false"
    :axios-instance="client"
    :height="320"
    :actions="mode === 'read' || mode === 'lookup' ? [] : mode === 'managed' ? ['create'] : ['create', 'edit']"
    :selectable="mode === 'lookup'"
    @selection-change="select"
    v-bind="editor"
  />
</template>
