<script setup lang="ts">
import { AppForm, type FormPresentation } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
import RecordFields from './RecordFields.vue';
const text = messages.showcase;
defineProps<{ presentation: FormPresentation }>();
const model = defineModel<{ id?: number; title?: string; description?: string; amount?: string | number; status?: string }>({
  required: true
});
const emit = defineEmits<{ submit: [] }>();
</script>
<template>
  <AppForm data-operation="edit" :presentation="presentation" :submit-label="text.atlas.save" @submit="emit('submit')">
    <p>{{ text.atlas.id }} · {{ model.id }}</p>
    <RecordFields v-model="model" />
  </AppForm>
</template>
