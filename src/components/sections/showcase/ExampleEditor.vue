<script setup lang="ts">
import { AppForm, FormSection } from '@amirjalili1374/ui-kit';
import { messages } from '@/messages';
import { useFormFields, type ServerFieldErrors } from '@/forms';
import { supportsTableForms } from '@/forms/tableCompatibility';
const model = defineModel<{ title?: string }>({ required: true });
const props = defineProps<{ independent?: boolean; loading?: boolean; formError?: string; fieldErrors?: ServerFieldErrors }>();
const { field, errors } = useFormFields(model, () => props.fieldErrors);
const title = field('title');
const emit = defineEmits<{ submit: [value: unknown] }>();
</script>
<template>
  <AppForm :loading="loading" :submit-label="independent ? messages.showcase.create : undefined" @submit="emit('submit', model)">
    <FormSection id="example-editor" :title="messages.showcase.sampleInfo">
      <v-text-field :label="messages.showcase.tableName" v-model="title" :disabled="loading" :error-messages="errors.title ?? formError" />
    </FormSection>
    <template v-if="!supportsTableForms && !independent" #actions><span hidden /></template>
  </AppForm>
</template>
