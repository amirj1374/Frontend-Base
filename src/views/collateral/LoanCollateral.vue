<script setup lang="ts">
import { computed, ref } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';
import { BaseBreadcrumb } from '@amirjalili1374/ui-kit/layout';
import { messages } from '@/messages';
import { useAppNavigation } from '@/navigation/useAppNavigation';
import RegisterCollateral from '@/components/sections/collateral/RegisterCollateral.vue';
import AssignCollateral from '@/components/sections/collateral/AssignCollateral.vue';
const props = defineProps<{ mode: 'register' | 'assign' }>();
const navigation = useAppNavigation();
const breadcrumbs = computed(() =>
  navigation.trail.value.map((entry, index, trail) => ({
    title: entry.title,
    to: entry.to,
    disabled: !entry.to || index === trail.length - 1
  }))
);
const busy = ref(false),
  revision = ref(0);
onBeforeRouteLeave(() => !busy.value);
onBeforeRouteUpdate(() => !busy.value);
</script>
<template>
  <BaseBreadcrumb :title="messages.pledge[props.mode]" :breadcrumbs="breadcrumbs" />
  <component
    :is="mode === 'register' ? RegisterCollateral : AssignCollateral"
    :key="mode + revision"
    @reset="revision++"
    @busy="busy = $event"
  />
</template>
