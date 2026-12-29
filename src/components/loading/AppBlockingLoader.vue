<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { AnimationItem } from 'lottie-web';
import { useBlockingLoaderStore } from '@/loading/blockingLoader';
import { createLoaderAnimation, scheduleLoaderPreload } from '@/loading/loaderAnimation';
import { messages } from '@/messages';

/**
 * The single application-level blocking loader. Mounted once (App.vue) and
 * driven only by the blocking-loader store; see docs/development/LOADING.md.
 */
const props = withDefaults(
  defineProps<{
    /** Element made `inert` while blocking (keyboard and pointer cannot reach it). */
    appRootSelector?: string;
    /** Teleport leaves the themed v-app subtree. */
    theme?: string;
    font?: string;
  }>(),
  { appRootSelector: '#app' }
);

/** Static frame shown when the user prefers reduced motion (fraction of the loop). */
const REDUCED_MOTION_FRAME_RATIO = 0.5;

const store = useBlockingLoaderStore();
const container = ref<HTMLElement | null>(null);
const animation = shallowRef<AnimationItem | null>(null);
const animationFailed = ref(false);
let creating: Promise<void> | null = null;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

function setAppInert(inert: boolean) {
  const root = document.querySelector<HTMLElement>(props.appRootSelector);
  if (!root) return;
  root.inert = inert;
  if (inert) root.setAttribute('aria-busy', 'true');
  else root.removeAttribute('aria-busy');
}

function ensureAnimation(): Promise<void> {
  if (animation.value || animationFailed.value || !container.value) return Promise.resolve();
  creating ??= createLoaderAnimation(container.value)
    .then((item) => {
      animation.value = item;
    })
    .catch(() => {
      animationFailed.value = true;
    })
    .finally(() => {
      creating = null;
    });
  return creating;
}

function startAnimation() {
  const item = animation.value;
  if (!item) return;
  if (prefersReducedMotion()) item.goToAndStop(Math.floor(item.totalFrames * REDUCED_MOTION_FRAME_RATIO), true);
  else item.play();
}

watch(
  () => store.visible,
  async (visible) => {
    setAppInert(visible);
    if (!visible) {
      animation.value?.pause();
      return;
    }
    await nextTick();
    await ensureAnimation();
    if (store.visible) startAnimation();
  },
  { immediate: true }
);

onMounted(() => scheduleLoaderPreload());

onBeforeUnmount(() => {
  setAppInert(false);
  animation.value?.destroy();
  animation.value = null;
});
</script>

<template>
  <Teleport to="body">
    <Transition name="app-blocking-loader-fade">
      <div
        v-show="store.visible"
        class="app-blocking-loader"
        :class="[theme && `v-theme--${theme}`, font]"
        role="status"
        aria-live="polite"
        :aria-hidden="!store.visible"
        dir="rtl"
        data-test="app-blocking-loader"
      >
        <div class="app-blocking-loader__content">
          <div ref="container" class="app-blocking-loader__animation" aria-hidden="true" />
          <span v-if="animationFailed" class="app-blocking-loader__fallback" aria-hidden="true" />
          <span class="app-blocking-loader__label">{{ messages.common.loading }}</span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped src="@/components/loading/AppBlockingLoader.css"></style>
