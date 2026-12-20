<script setup lang="ts">
import { messages } from '@/messages';
</script>

<template>
  <v-row no-gutters class="h-screen">
    <v-col class="d-flex align-center justify-center">
      <div class="text-center">
        <div class="CardMediaWrapper">
          <img src="@/assets/images/maintenance/img-error-bg.svg" alt="" class="w-100" />
          <img src="@/assets/images/maintenance/img-error-blue.svg" alt="" class="CardMediaParts" />
          <img src="@/assets/images/maintenance/img-error-text.svg" alt="" class="CardMediaBuild" />
          <img src="@/assets/images/maintenance/img-error-purple.svg" alt="" class="CardMediaBuild" />
        </div>
        <h1 class="text-h1">{{ messages.errors.notFound }}</h1>
        <p>
          <small>{{ messages.errors.backHome }}</small>
        </p>
        <v-btn variant="flat" color="primary" class="mt-4" to="/" prepend-icon="$home">{{ messages.errors.home }}</v-btn>
      </div>
    </v-col>
  </v-row>
</template>
<style lang="scss">
.CardMediaWrapper {
  max-width: 720px;
  margin: 0 auto;
  position: relative;
}
.CardMediaBuild {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  animation: 5s bounce ease-in-out infinite;
}
.CardMediaParts {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  animation: 10s blink ease-in-out infinite;
}
</style>
