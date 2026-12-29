<script setup lang="ts">
import { AppForm, FormSection, type FormPresentation } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
import { ref, watch } from 'vue';
const text = messages.showcase;
const props = defineProps<{ presentation: FormPresentation; modelValue: { title?: string; status?: string } }>();
const emit = defineEmits<{ apply: [criteria: { title?: string; status?: string | null }] }>();
// Cancel must leave the applied criteria untouched.
const title = ref(props.modelValue.title);
const status = ref(props.modelValue.status);
// Reopening during the leave animation can reuse the previous component.
watch(
  () => props.modelValue,
  (criteria) => {
    title.value = criteria.title;
    status.value = criteria.status;
  }
);
</script>
<template>
  <AppForm data-operation="filter" :presentation="presentation" @submit="emit('apply', { title: title?.trim(), status })">
    <FormSection id="search" :title="text.atlas.search">
      <v-text-field v-model="title" clearable :label="text.tableName" />
    </FormSection>
    <FormSection id="criteria" :title="text.atlas.criteria">
      <v-select v-model="status" clearable :items="[text.active, text.inactive]" :label="text.status" />
    </FormSection>
  </AppForm>
</template>
