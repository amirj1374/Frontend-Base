<script setup lang="ts">
import { computed } from 'vue';
import type { AccessRequirement } from '@/access/policy';
import { useAccessStore } from '@/stores/access';
const props = defineProps<{ requirement?: AccessRequirement }>();
const access = useAccessStore();
void access.ensureLoaded();
const allowed = computed(() => access.evaluate(props.requirement));
</script>
<template>
  <slot v-if="allowed" />
  <slot v-else name="fallback" />
</template>
