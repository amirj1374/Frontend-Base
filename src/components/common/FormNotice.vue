<script setup lang="ts">
import { mdiInformationOutline, mdiAlertCircleOutline, mdiCheckCircleOutline, mdiRefresh } from '@mdi/js';
import { messages } from '@/messages';
import { computed } from 'vue';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';

const customizer = useCustomizerStore();
const surfaces = {
  'premium-executive': { variant: 'flat', rounded: 'lg', elevation: 1, border: 'start' },
  minimal: { variant: 'flat', rounded: 'lg', elevation: 0, border: 'start' },
  precision: { variant: 'flat', rounded: 'sm', elevation: 0, border: 'start' },
  monochrome: { variant: 'flat', rounded: 'sm', elevation: 0, border: 'start' },
  glass: { variant: 'tonal', rounded: 'lg', elevation: 1, border: false },
  elevated: { variant: 'elevated', rounded: 'lg', elevation: 3, border: 'start' },
  rounded: { variant: 'tonal', rounded: 'xl', elevation: 1, border: false },
  tonal: { variant: 'tonal', rounded: 'lg', elevation: 0, border: false }
} as const;
const surface = computed(() => surfaces[customizer.surfaceStyle] ?? surfaces.minimal);

const icons = { info: mdiInformationOutline, error: mdiAlertCircleOutline, success: mdiCheckCircleOutline };
const props = defineProps<{ type: keyof typeof icons; retryable?: boolean; loading?: boolean }>();
const accent = computed(() => (props.type === 'info' ? 'primary' : props.type));
defineEmits<{ retry: [] }>();
</script>

<template>
  <v-alert
    :type="type"
    :role="type === 'error' ? 'alert' : 'status'"
    v-bind="surface"
    :color="surface.variant === 'tonal' ? accent : 'surface'"
    :border-color="accent"
    density="compact"
    class="mb-4 text-start"
  >
    <template #prepend>
      <v-avatar :color="accent" variant="tonal" size="32">
        <v-icon :icon="'svg:' + icons[type]" size="21" />
      </v-avatar>
    </template>
    <div class="d-flex flex-wrap align-center justify-space-between ga-2">
      <div class="text-body-2 text-on-surface text-break"><slot /></div>
      <v-btn
        v-if="retryable"
        :loading="loading"
        :color="type"
        variant="outlined"
        size="small"
        type="button"
        :prepend-icon="'svg:' + mdiRefresh"
        @click="$emit('retry')"
        >{{ messages.common.retry }}</v-btn
      >
    </div>
  </v-alert>
</template>
