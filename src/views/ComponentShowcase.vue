<script setup lang="ts">
import { computed, ref } from 'vue';
import { messages } from '@/messages';
import {
  AppConfirmAction,
  AppEmptyState,
  AppFilePreview,
  AppFilterBar,
  AppFormSection,
  AppNotificationCenter,
  AppPageHeader,
  AppStatusBadge,
  CustomDataTable,
  type AppNotification,
  type Header,
  type PreviewFile
} from '@amirjalili1374/ui-kit';
import type { AxiosInstance } from 'axios';
import { useBlockingLoaderStore } from '@/loading/blockingLoader';

// DataTable demo: client rows backed by an in-memory stand-in for the HTTP client,
// so create/edit work in DEMO mode without a backend. Sample data only.
interface ShowcaseRow {
  id: number;
  title: string;
  amount: number;
  status: string;
}
const tableHeaders: Header[] = [
  { title: messages.showcase.tableName, key: 'title' },
  { title: messages.showcase.tableAmount, key: 'amount', type: 'money' },
  { title: messages.showcase.status, key: 'status' }
];
const tableRows = ref<ShowcaseRow[]>([
  { id: 1, title: messages.showcase.sampleRowOne, amount: 0, status: messages.showcase.active },
  { id: 2, title: messages.showcase.sampleRowTwo, amount: 1250000, status: messages.showcase.inactive }
]);
const pageOf = (rows: ShowcaseRow[]) => ({
  data: { content: rows, page: { number: 0, size: 10, totalElements: rows.length, totalPages: 1 } }
});
const showcaseApi = {
  get: async () => pageOf(tableRows.value),
  post: async (_url: string, row: Omit<ShowcaseRow, 'id'>) => {
    tableRows.value = [...tableRows.value, { ...row, id: Date.now() }];
    return { data: undefined };
  },
  put: async (_url: string, row: ShowcaseRow) => {
    tableRows.value = tableRows.value.map((item) => (item.id === row.id ? row : item));
    return { data: undefined };
  },
  delete: async () => ({ data: undefined })
} as unknown as AxiosInstance;

const blockingLoader = useBlockingLoaderStore();
const demoBlockingLoader = () => blockingLoader.run(() => new Promise<void>((resolve) => setTimeout(resolve, 1500)));

const showFilters = ref(true);
const showConfirmation = ref(false);
const showNotifications = ref(false);
const files = ref<PreviewFile[]>([
  { id: 1, name: messages.showcase.guide, type: 'PDF', size: '1.2 MB' },
  { id: 2, name: messages.showcase.sampleImage, type: 'PNG', size: '420 KB' }
]);
const notifications = ref<AppNotification[]>([]);
const localizedNotifications = computed<AppNotification[]>(() =>
  notifications.value.length
    ? notifications.value
    : [
        {
          id: 1,
          title: messages.showcase.saved,
          description: messages.showcase.savedDescription,
          time: messages.showcase.now,
          read: false
        },
        {
          id: 2,
          title: messages.showcase.ready,
          description: messages.showcase.readyDescription,
          time: messages.showcase.minutesAgo,
          read: true
        }
      ]
);
</script>

<template>
  <main class="showcase">
    <AppPageHeader :title="messages.showcase.title" :subtitle="messages.showcase.subtitle">
      <template #actions>
        <AppNotificationCenter
          v-model="showNotifications"
          :notifications="localizedNotifications"
          @read-all="notifications = localizedNotifications.map((item) => ({ ...item, read: true }))"
        />
        <v-btn color="primary" @click="showConfirmation = true">{{ messages.showcase.action }}</v-btn>
      </template>
    </AppPageHeader>

    <AppFilterBar v-model="showFilters" :title="messages.showcase.filters" @reset="undefined" @submit="undefined">
      <v-text-field :label="messages.showcase.search" hide-details />
      <v-select
        :label="messages.showcase.status"
        :items="[messages.showcase.all, messages.showcase.active, messages.showcase.inactive]"
        hide-details
      />
      <v-text-field :label="messages.showcase.date" hide-details readonly prepend-inner-icon="$calendar" />
    </AppFilterBar>

    <section class="showcase__grid">
      <AppFormSection :title="messages.showcase.sampleInfo" :description="messages.showcase.formDescription">
        <v-text-field :label="messages.showcase.fullName" hide-details />
        <v-text-field :label="messages.showcase.phone" hide-details />
        <v-text-field :label="messages.showcase.email" hide-details />
        <v-select :label="messages.showcase.category" :items="[messages.showcase.optionOne, messages.showcase.optionTwo]" hide-details />
      </AppFormSection>

      <v-card class="showcase__card">
        <v-card-title>{{ messages.showcase.states }}</v-card-title>
        <v-card-text class="d-flex flex-wrap ga-3">
          <AppStatusBadge :label="messages.showcase.reviewing" color="warning" />
          <AppStatusBadge :label="messages.showcase.approved" color="success" icon="$success" />
          <AppStatusBadge :label="messages.showcase.needsAction" color="error" />
          <AppStatusBadge :label="messages.showcase.draft" color="secondary" />
        </v-card-text>
      </v-card>

      <v-card class="showcase__card">
        <v-card-title>{{ messages.showcase.files }}</v-card-title>
        <v-card-text
          ><AppFilePreview
            :files="files"
            removable
            downloadable
            @remove="(file) => (files = files.filter((item) => item.id !== file.id))"
            @download="() => undefined"
        /></v-card-text>
      </v-card>

      <v-card class="showcase__card"
        ><AppEmptyState
          :title="messages.showcase.emptyTitle"
          :description="messages.showcase.emptyDescription"
          :action-text="messages.showcase.create"
          @action="showConfirmation = true"
      /></v-card>

      <v-card class="showcase__card showcase__wide" data-test="showcase-table">
        <v-card-title class="d-flex align-center justify-space-between">
          {{ messages.showcase.tableTitle }}
          <v-btn variant="tonal" data-test="showcase-loader" @click="demoBlockingLoader">{{ messages.showcase.loaderDemo }}</v-btn>
        </v-card-title>
        <v-card-text>
          <CustomDataTable
            api-resource="/showcase/items"
            :headers="tableHeaders"
            :items="tableRows"
            :auto-fetch="false"
            :actions="['create', 'edit']"
            :axios-instance="showcaseApi"
            :height="320"
          />
        </v-card-text>
      </v-card>
    </section>

    <AppConfirmAction
      v-model="showConfirmation"
      :title="messages.showcase.confirmTitle"
      :description="messages.showcase.confirmDescription"
      :confirm-text="messages.showcase.confirm"
      @confirm="showConfirmation = false"
    />
  </main>
</template>

<style scoped>
.showcase {
  display: grid;
  gap: 20px;
  padding: 16px;
  max-width: 1400px;
  margin: auto;
}
.showcase__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.showcase__grid > :first-child {
  grid-column: 1/-1;
}
.showcase__card {
  border-radius: var(--app-text-field-radius, 12px);
}
.showcase__wide {
  grid-column: 1/-1;
}
@media (max-width: 800px) {
  .showcase {
    padding: 8px;
  }
  .showcase__grid {
    grid-template-columns: 1fr;
  }
}
</style>
