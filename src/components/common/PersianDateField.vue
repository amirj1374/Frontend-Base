<script setup lang="ts">
import { ref, watch } from 'vue';
import { mdiCalendarMonth } from '@mdi/js';
import { formatPersianDate } from '@/forms/persianDate';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<{ modelValue?: string | null; disabled?: boolean; clearable?: boolean }>(), {
  clearable: true
});
const emit = defineEmits<{ 'update:modelValue': [day: string] }>();
const picker = ref<{ focus: () => void }>();
let pending = false;
function open() {
  if (props.disabled) return;
  pending = !picker.value;
  picker.value?.focus();
}
watch(
  picker,
  () => {
    if (pending) open();
  },
  { flush: 'post' }
);
</script>

<template>
  <div class="persian-date-field">
    <v-text-field
      v-bind="$attrs"
      :model-value="formatPersianDate(modelValue)"
      :validation-value="modelValue || ''"
      :disabled="disabled"
      :clearable="clearable"
      :append-inner-icon="mdiCalendarMonth"
      readonly
      hide-details="auto"
      @click:control="open"
      @click:append-inner="open"
      @keydown.enter.prevent="open"
      @click:clear="emit('update:modelValue', '')"
    />
    <Vue3PersianDatetimePicker
      ref="picker"
      :model-value="modelValue || ''"
      :disabled="disabled"
      format="YYYY-MM-DD"
      display-format="jYYYY/jMM/jDD"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
</template>

<style scoped src="./PersianDateField.css"></style>
