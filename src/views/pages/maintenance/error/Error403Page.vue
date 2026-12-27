<template>
  <v-row no-gutters class="h-screen">
    <v-col class="d-flex align-center justify-center">
      <div class="text-center">
        <div class="CardMediaWrapper">
          <img src="@/assets/images/maintenance/img-error-bg.svg" alt="" class="w-100" />
          <img src="@/assets/images/maintenance/img-error-blue.svg" alt="" class="CardMediaParts" />
          <img src="@/assets/images/maintenance/img-error-purple.svg" alt="" class="CardMediaBuild" />
          <div class="AccessDeniedIcon">
            <IconShieldCancel size="120" color="#f44336" />
          </div>
        </div>
        <h1 class="text-h1 mb-4">{{ messages.errors.forbidden }}</h1>
        <p class="text-h6 mb-4 text-medium-emphasis">
          {{ messages.errors.forbiddenDescription }}
        </p>
        <p class="text-body-2 mb-6 text-medium-emphasis">
          {{ messages.errors.forbiddenHelp }}
        </p>
        <v-btn variant="flat" color="primary" size="large" @click="$router.push('/')" prepend-icon="$home">
          {{ messages.errors.backHome }}
        </v-btn>
      </div>
    </v-col>
  </v-row>
</template>

<script setup>
import { IconShieldCancel } from '@tabler/icons-vue';
import { messages } from '@/messages';
</script>

<style lang="scss" src="@/views/pages/maintenance/error/Error403Page.scss"></style>
