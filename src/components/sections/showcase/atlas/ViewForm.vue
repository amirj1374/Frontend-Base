<script setup lang="ts">
import { AppForm, FormSection, type FormPresentation } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
const text = messages.showcase;

defineProps<{
  presentation: FormPresentation;
  modelValue: { id: number; title: string; description?: string; amount: number; status: string };
}>();
</script>
<template>
  <AppForm data-operation="view" :presentation="presentation">
    <FormSection id="info" :title="text.atlas.info">
      <p>{{ text.atlas.id }} · {{ modelValue.id }}</p>
      <p>{{ text.tableName }} · {{ modelValue.title }}</p>
      <p>{{ text.atlas.description }} · {{ modelValue.description || text.atlas.empty }}</p>
    </FormSection>
    <FormSection id="details" :title="text.atlas.details">
      <p>{{ text.tableAmount }} · {{ modelValue.amount.toLocaleString('fa-IR') }}</p>
      <p>{{ text.status }} · {{ modelValue.status }}</p>
    </FormSection>
  </AppForm>
</template>
