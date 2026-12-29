<script lang="ts" setup>
import { PAGE_SIZE } from '@/config/pagination';
defineOptions({ name: 'SettingsPage' });
import { computed, ref } from 'vue';
import { messages } from '@/messages';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { AtlasTable } from '@amirjalili1374/ui-kit/table';
import '@amirjalili1374/ui-kit/styles/table.css';
import Settings from '@/components/sections/settings/settings.vue';

const page = computed(() => ({ title: messages.settings.title }));
const error = ref<string | null>(null);
const showError = ref(false);
const breadcrumbs = computed(() => [
  {
    title: messages.settings.title,
    disabled: false,
    href: '#'
  }
]);

const headers = computed(() => [
  {
    title: messages.settings.name,
    key: 'name',
    sortable: true,
    width: 150
  },
  {
    title: messages.settings.description,
    key: 'description',
    sortable: true,
    width: 150
  },
  {
    title: messages.settings.value,
    key: 'value',
    sortable: true,
    width: 300
  }
]);
</script>

<template>
  <BaseBreadcrumb :title="page.title" :breadcrumbs="breadcrumbs"></BaseBreadcrumb>
  <div class="primary-section">
    <AtlasTable
      ref="dataTableRef"
      :headers="headers"
      data-mode="server"
      :page-size="PAGE_SIZE"
      api-resource="services/postservice/api/post-configuration"
      :auto-fetch="false"
      :show-pagination="true"
      :height="540"
      :filter-component="Settings"
      :actions="['filter']"
      :global-fetch="true"
    />
  </div>
  <v-snackbar v-model="showError" color="error" timeout="5500">
    {{ error }}
  </v-snackbar>
</template>

<style lang="scss" scoped src="@/views/settings/settings.scss"></style>
