<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit';
import { normalizeDigits, rules, useFormValidation } from '@/forms';
import type { ServerFieldErrors } from '@/forms/serverErrors';
import { messages } from '@/messages';
import type { CollateralGroupRow } from '@/services/modules/collateral';

const props = defineProps<{
  modelValue: Record<string, unknown>;
  rows: CollateralGroupRow[];
  loading: boolean;
  fieldErrors: ServerFieldErrors;
  formError: string;
}>();
const emit = defineEmits<{
  'update:modelValue': [value: Record<string, unknown>];
  submit: [value: { collateralTypeId: number; collateralGroupTypeId: number }];
}>();
const { formRef, submit } = useFormValidation();
const cleared = ref<string[]>([]);
watch(
  () => props.fieldErrors,
  () => {
    cleared.value = [];
  }
);
const errorsFor = (field: string) => (cleared.value.includes(field) ? [] : (props.fieldErrors[field] ?? []));
const clearServerError = (field: string) => {
  cleared.value = [...cleared.value, field];
};
const types = computed(() =>
  [...new Map(props.rows.filter((row) => row.collateralTypeId != null).map((row) => [row.collateralTypeId, row])).values()].map((row) => ({
    title: row.collateralTypeName,
    value: row.collateralTypeId
  }))
);
const typeId = computed({
  get: () => props.modelValue.collateralTypeId as number | null | undefined,
  set: (value) => emit('update:modelValue', { ...props.modelValue, collateralTypeId: value })
});
const groupId = computed({
  get: () => props.modelValue.collateralGroupTypeId as string | null | undefined,
  set: (value) => emit('update:modelValue', { ...props.modelValue, collateralGroupTypeId: value })
});
async function save() {
  await submit(() =>
    emit('submit', { collateralTypeId: typeId.value!, collateralGroupTypeId: Number(normalizeDigits(groupId.value ?? '')) })
  );
}
</script>

<template>
  <AppForm ref="formRef" :loading="loading" :submit-label="messages.collateral.submit" @submit="save">
    <v-alert v-if="formError" type="error" variant="tonal" class="mb-4">{{ formError }}</v-alert>
    <FormSection id="collateral-group" :title="messages.collateral.submit">
      <v-row>
        <v-col cols="12" sm="6">
          <v-select
            v-model="typeId"
            :items="types"
            :label="messages.collateral.type"
            :rules="[rules.required()]"
            :error-messages="errorsFor('collateralTypeId')"
            @update:model-value="clearServerError('collateralTypeId')"
          />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field
            v-model="groupId"
            :label="messages.collateral.groupId"
            :hint="messages.collateral.groupHelp"
            persistent-hint
            inputmode="numeric"
            :rules="[rules.required(), rules.digits(), rules.min(1), rules.max(Number.MAX_SAFE_INTEGER)]"
            :error-messages="errorsFor('collateralGroupTypeId')"
            @update:model-value="clearServerError('collateralGroupTypeId')"
          />
        </v-col>
      </v-row>
    </FormSection>
  </AppForm>
</template>
