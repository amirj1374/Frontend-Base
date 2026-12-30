<script setup lang="ts">
import { computed } from 'vue';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import type { InquiryKind } from '@/services/modules/loanInquiry';
import LoanInquiry from '@/components/sections/lending/approval/LoanInquiry.vue';
defineProps<{ kind: InquiryKind }>();
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
</script>
<template>
  <BaseBreadcrumb :title="messages.inquiry[kind]" :breadcrumbs="breadcrumbs" />
  <LoanInquiry :key="kind" :kind="kind" />
</template>
