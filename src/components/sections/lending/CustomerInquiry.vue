<script setup lang="ts">
import { computed } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { inquiryDetails } from './customerInquiryFields';
const props = defineProps<{ modelValue: Record<string, unknown> }>();
const sections = computed(() => inquiryDetails(props.modelValue));
</script>
<template>
  <AppForm hide-actions>
    <FormSection v-for="group in sections" :key="group.title" :title="group.title" :id="group.fields[0].key">
      <v-row dense>
        <v-col v-for="field in group.fields" :key="field.key" cols="12" sm="6" md="4">
          <div class="text-caption text-medium-emphasis">{{ field.label }}</div>
          <strong class="text-break">{{ field.value }}</strong>
        </v-col>
      </v-row>
    </FormSection>
  </AppForm>
</template>
