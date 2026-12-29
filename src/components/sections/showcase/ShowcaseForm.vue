<script setup lang="ts">
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { messages } from '@/messages';
</script>

<template>
  <AppForm>
    <FormSection id="sample-info" :title="messages.showcase.sampleInfo">
      <p>{{ messages.showcase.formDescription }}</p>
      <v-row>
        <v-col cols="12" sm="6"><v-text-field :label="messages.showcase.fullName" hide-details /></v-col>
        <v-col cols="12" sm="6"><v-text-field :label="messages.showcase.phone" hide-details /></v-col>
        <v-col cols="12" sm="6"><v-text-field :label="messages.showcase.email" hide-details /></v-col>
        <v-col cols="12" sm="6">
          <v-select :label="messages.showcase.category" :items="[messages.showcase.optionOne, messages.showcase.optionTwo]" hide-details />
        </v-col>
      </v-row>
    </FormSection>
    <template #actions><span hidden aria-hidden="true"></span></template>
  </AppForm>
</template>
