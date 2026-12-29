<script setup lang="ts">
import { FormSection } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
import { max, digits, required, useFormFields } from '@/forms';
const text = messages.showcase;
const model = defineModel<{ id?: number; title?: string; description?: string; amount?: string | number; status?: string }>({
  required: true
});
const { field } = useFormFields(model);
const title = field('title'),
  description = field('description'),
  amount = field('amount'),
  status = field('status');
</script>
<template>
  <FormSection id="info" :title="text.atlas.info">
    <v-text-field v-model="title" :label="text.tableName" :rules="[required()]" />
    <v-text-field v-model="description" :label="text.atlas.description" />
  </FormSection>
  <FormSection id="details" :title="text.atlas.details">
    <v-text-field
      v-model="amount"
      :label="text.tableAmount"
      inputmode="numeric"
      :rules="[required(), digits(), max(Number.MAX_SAFE_INTEGER)]"
    />
    <v-select v-model="status" :items="[text.active, text.inactive]" :label="text.status" :rules="[required()]" />
  </FormSection>
</template>
