<template>
  <v-locale-provider :rtl="customizer.direction === 'rtl'">
    <v-app>
      <v-row no-gutters class="h-screen">
        <v-col class="d-flex align-center justify-center">
          <div class="text-center">
            <div class="CardMediaWrapper">
              <img src="@/assets/images/maintenance/img-error-bg.svg" alt="" class="w-100" />
              <img src="@/assets/images/maintenance/img-error-blue.svg" alt="" class="CardMediaParts" />
              <img src="@/assets/images/maintenance/img-error-purple.svg" alt="" class="CardMediaBuild" />
              <div class="AuthErrorIcon">
                <IconAlertCircle size="120" color="#f44336" />
              </div>
            </div>
            <h1 class="text-h1 mb-4">{{ content.title }}</h1>
            <p class="text-h6 mb-4 text-medium-emphasis">
              {{ content.description }}
            </p>
            <p class="text-body-2 mb-6 text-medium-emphasis">
              {{ content.help }}
            </p>
            <v-btn
              v-if="content.retryable"
              variant="flat"
              color="primary"
              size="large"
              @click="handleRetry"
              prepend-icon="$refresh"
              class="me-2"
            >
              {{ messages.errors.retry }}
            </v-btn>
            <v-btn variant="outlined" color="primary" size="large" @click="handleGoHome" prepend-icon="$home">
              {{ messages.errors.backHome }}
            </v-btn>
            <div class="mt-6">
              <v-alert type="error" variant="tonal" class="text-start error-details-alert" max-width="600">
                <div class="text-caption font-weight-bold mb-1">{{ messages.errors.details }}</div>
                <div class="text-body-2">{{ errorMessage || content.fallbackDetail }}</div>
              </v-alert>
            </div>
          </div>
        </v-col>
      </v-row>
    </v-app>
  </v-locale-provider>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconAlertCircle } from '@tabler/icons-vue';
import { messages } from '@/messages';
import { useCustomizerStore } from '@amirjalili1374/ui-kit/runtime';
import { describeFatalError } from '@/errors/fatalErrorContent';
import type { AppErrorKind } from '@/errors/appError';

const customizer = useCustomizerStore();

interface Props {
  error?: string | Error | unknown;
  /** Error kind from normalizeAppError; selects the content. Omitted = authentication content. */
  kind?: AppErrorKind;
}

const props = withDefaults(defineProps<Props>(), {
  error: undefined,
  kind: undefined
});

const content = computed(() => describeFatalError(props.kind));

const errorMessage = computed(() => {
  if (!props.error) return '';
  if (typeof props.error === 'string') return props.error;
  if (props.error instanceof Error) return props.error.message;
  return String(props.error);
});

const handleRetry = () => {
  window.location.reload();
};

const handleGoHome = () => {
  window.location.href = '/';
};
</script>

<style lang="scss" src="@/views/pages/maintenance/error/Error401Page.scss"></style>
