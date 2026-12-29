<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit';
import { normalizeDigits, rules, useFormFields } from '@/forms';
import type { ServerFieldErrors } from '@/forms/serverErrors';
import { messages } from '@/messages';

const props = defineProps<{
  types: { title: string; value: number }[];
  loadTypes?: (signal: AbortSignal) => Promise<{ title: string; value: number }[]>;
  loading: boolean;
  fieldErrors: ServerFieldErrors;
  formError: string;
}>();
const allTypes = ref<typeof props.types>();
const fetching = ref(false);
const failed = ref(false);
const controller = new AbortController();
onBeforeUnmount(() => controller.abort());
onMounted(async () => {
  if (!props.loadTypes) return;
  fetching.value = true;
  try {
    allTypes.value = await props.loadTypes(controller.signal);
  } catch {
    failed.value = !controller.signal.aborted;
  } finally {
    fetching.value = false;
  }
});
const emit = defineEmits<{
  submit: [value: { collateralTypeId: number; collateralGroupTypeId: number }];
}>();
const model = defineModel<{ collateralTypeId?: number | null; collateralGroupTypeId?: string | null }>({ required: true });
const { field, errors } = useFormFields(model, () => props.fieldErrors);
const typeId = field('collateralTypeId');
const groupId = field('collateralGroupTypeId');
function save() {
  if (props.loading || typeId.value == null) return;
  emit('submit', { collateralTypeId: typeId.value, collateralGroupTypeId: Number(normalizeDigits(groupId.value ?? '')) });
}
</script>

<template>
  <AppForm :loading="loading" :submit-label="messages.collateral.submit" @submit="save">
    <v-alert v-if="formError" type="error" variant="tonal" class="mb-4">{{ formError }}</v-alert>
    <FormSection id="collateral-group" :title="messages.collateral.submit">
      <v-row>
        <v-col cols="12" sm="6">
          <v-select
            v-model="typeId"
            :items="allTypes ?? types"
            :loading="fetching"
            :label="messages.collateral.type"
            :rules="[rules.required()]"
            :error-messages="failed ? messages.collateral.loadError : errors.collateralTypeId"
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
            :error-messages="errors.collateralGroupTypeId"
          />
        </v-col>
      </v-row>
    </FormSection>
  </AppForm>
</template>
