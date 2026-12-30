<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit/forms';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import type { LoanFile } from '@/services/modules/approval';
import ApprovalRegistration from '@/components/sections/lending/approval/ApprovalRegistration.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import LoanFileLookup from '@/components/sections/lending/approval/LoanFileLookup.vue';
const m = messages.approval;
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
const mode = ref('new'),
  revision = ref(0);
const file = ref<LoanFile | null>(null),
  busy = ref(false),
  registered = ref('');
function clear() {
  if (busy.value) return;
  file.value = null;
  registered.value = '';
  revision.value++;
}
</script>
<template>
  <BaseBreadcrumb :title="m.title" :breadcrumbs="breadcrumbs" />
  <div class="d-flex flex-wrap ga-2 align-center justify-space-between mb-4">
    <v-btn-toggle v-model="mode" mandatory color="primary" variant="tonal" :disabled="busy" @update:model-value="clear">
      <v-btn value="new">{{ m.newRequest }}</v-btn
      ><v-btn value="file">{{ m.existing }}</v-btn>
    </v-btn-toggle>
    <v-btn variant="text" :disabled="busy" @click="clear">{{ registered ? messages.registration.more : m.clear }}</v-btn>
  </div>
  <FormNotice v-if="registered" type="success">{{ messages.registration.success }} {{ m.file }} {{ registered }}</FormNotice>
  <ApprovalRegistration
    v-else-if="mode === 'new'"
    :key="revision"
    @busy="busy = $event"
    @registered="
      registered = $event;
      busy = false;
    "
  />
  <AppForm v-else hide-actions :key="'file' + revision">
    <FormSection id="file" :title="m.loanSelect">
      <LoanFileLookup v-model="file" />
      <v-row v-if="file" dense>
        <v-col cols="12" md="6"><v-text-field readonly :label="m.customerName" :model-value="file.customerTitle" /></v-col>
        <v-col cols="12" md="6"><v-text-field readonly :label="m.customerNumber" :model-value="file.customerCodes" /></v-col>
        <v-col cols="12" md="4"><v-text-field readonly :label="messages.lending.contract" :model-value="file.contractTitle" /></v-col>
        <v-col cols="12" md="4"><v-text-field readonly :label="messages.lending.facility" :model-value="file.facilityTitle" /></v-col>
        <v-col cols="12" md="4"><v-text-field readonly :label="m.branch" :model-value="file.branchCode" /></v-col>
      </v-row>
    </FormSection>
  </AppForm>
</template>
