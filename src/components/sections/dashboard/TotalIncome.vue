<script setup lang="ts">
import { computed } from 'vue';
import { IconBuildingStore, IconTableShare } from '@tabler/icons-vue';

import { useAuthStore } from '@/stores/auth';
import { useBaseStore } from '@/stores/base';
import { messages } from '@/messages';

// 🟢 store
const authStore = useAuthStore();
const baseStore = useBaseStore();

const displayName = computed(() => authStore.claims?.name ?? '—');
const position = computed(() => authStore.claims?.position ?? '—');
const branchCode = computed(() => authStore.claims?.branchCode ?? '—');

const branchName = computed(() => {
  return branchCode.value ? baseStore.getBranchNameByCode(branchCode.value) : '—';
});
</script>

<template>
  <div class="total-income">
    <!-- Role / Position -->
    <v-card elevation="0" class="bubble-shape-sm overflow-hidden bubble-warning">
      <v-card-text class="pa-5">
        <div class="d-flex align-center ga-4">
          <v-btn color="lightsecondary" icon rounded="sm" variant="flat" class="ti-btn-secondary">
            <IconBuildingStore stroke-width="1.5" width="25" class="ti-icon" />
          </v-btn>

          <div>
            <!-- اگر "نقش" منظور business role است از translatedRoles استفاده کن
                 اگر "سمت" منظورته از position -->
            <h3 class="text-h3 font-weight-medium">
              {{ position }}
              <!-- یا: {{ translatedRoles }} -->
            </h3>
            <span class="text-subtitle-1 text-disabled font-weight-medium">{{ messages.dashboard.role }}</span>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- Full Name (از auth) -->
    <v-card elevation="0" class="bg-primary overflow-hidden bubble-shape-sm bubble-primary">
      <v-card-text class="pa-5">
        <div class="d-flex align-center ga-4">
          <v-btn color="darkprimary" icon rounded="sm" variant="flat" class="ti-btn-primary">
            <IconTableShare stroke-width="1.5" width="25" class="ti-icon" />
          </v-btn>

          <div>
            <h3 class="text-h3">
              {{ displayName }}
            </h3>
            <span class="text-subtitle-1 text-medium-emphasis text-white">{{ messages.dashboard.fullName }}</span>
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- Branch (کد از auth، نام از customerInfo) -->
    <v-card elevation="0" class="bubble-shape-sm overflow-hidden bubble-warning">
      <v-card-text class="pa-5">
        <div class="d-flex align-center ga-4">
          <v-btn color="lightsecondary" icon rounded="sm" variant="flat" class="ti-btn-secondary">
            <IconBuildingStore stroke-width="1.5" width="25" class="ti-icon" />
          </v-btn>

          <div>
            <h3 class="text-h3 font-weight-medium">{{ branchCode }} - {{ branchName }}</h3>
            <span class="text-subtitle-1 text-disabled font-weight-medium">{{ messages.dashboard.branch }}</span>
          </div>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<style scoped src="@/components/sections/dashboard/TotalIncome.css"></style>
