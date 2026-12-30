<script setup lang="ts">
import { computed, ref } from 'vue';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import ApprovalRegistration from '@/components/sections/lending/approval/ApprovalRegistration.vue';
import FormNotice from '@/components/common/FormNotice.vue';
import LoanInquiry from '@/components/sections/lending/approval/LoanInquiry.vue';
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
const busy = ref(false),
  registered = ref('');
function clear() {
  if (busy.value) return;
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
  <LoanInquiry v-else :key="'file' + revision" />
</template>
