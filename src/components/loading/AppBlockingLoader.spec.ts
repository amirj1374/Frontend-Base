import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

// happy-dom cannot render SVG animations: replace the lazy Lottie module with a fake instance.
const { fakeAnimation, createLoaderAnimation } = vi.hoisted(() => {
  const fakeAnimation = { totalFrames: 200, play: vi.fn(), pause: vi.fn(), goToAndStop: vi.fn(), destroy: vi.fn() };
  return { fakeAnimation, createLoaderAnimation: vi.fn(async () => fakeAnimation) };
});
vi.mock('@/loading/loaderAnimation', () => ({ createLoaderAnimation, scheduleLoaderPreload: vi.fn() }));

import AppBlockingLoader from './AppBlockingLoader.vue';
import { useBlockingLoaderStore } from '@/loading/blockingLoader';

const flush = async () => {
  for (let i = 0; i < 5; i++) await nextTick();
};
const overlay = () => document.body.querySelector<HTMLElement>('[data-test="app-blocking-loader"]')!;

function setReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  })) as unknown as typeof window.matchMedia;
}

describe('AppBlockingLoader', () => {
  let wrapper: VueWrapper | null = null;
  let appRoot: HTMLElement;

  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    setReducedMotion(false);
    appRoot = document.createElement('div');
    appRoot.id = 'app';
    document.body.appendChild(appRoot);
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    appRoot.remove();
  });

  const mountLoader = () => {
    wrapper = mount(AppBlockingLoader);
    return useBlockingLoaderStore();
  };

  it('renders one teleported, hidden overlay while idle and does not create the animation', async () => {
    mountLoader();
    await flush();
    expect(document.body.querySelectorAll('[data-test="app-blocking-loader"]')).toHaveLength(1);
    expect(overlay().style.display).toBe('none');
    expect(createLoaderAnimation).not.toHaveBeenCalled();
    expect(appRoot.inert).toBeFalsy();
  });

  it('tracks the active theme outside v-app without restarting the animation', async () => {
    const store = mountLoader();
    await wrapper!.setProps({ theme: 'TerracottaMossTheme', font: 'vazir' });
    store.visible = true;
    await flush();
    expect(overlay().classList.contains('v-theme--TerracottaMossTheme')).toBe(true);
    await wrapper!.setProps({ theme: 'DarkTerracottaMossTheme' });
    expect(overlay().classList.contains('v-theme--TerracottaMossTheme')).toBe(false);
    expect(overlay().classList.contains('v-theme--DarkTerracottaMossTheme')).toBe(true);
    expect(overlay().classList.contains('vazir')).toBe(true);
    expect(createLoaderAnimation).toHaveBeenCalledTimes(1);
  });

  it('blocks the app, announces status and plays the custom animation while visible', async () => {
    const store = mountLoader();
    store.visible = true;
    await flush();

    expect(overlay().style.display).not.toBe('none');
    expect(overlay().getAttribute('role')).toBe('status');
    expect(overlay().textContent).toContain('لطفا منتظر بمانید');
    expect(appRoot.inert).toBe(true);
    expect(appRoot.getAttribute('aria-busy')).toBe('true');
    expect(createLoaderAnimation).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(fakeAnimation.play).toHaveBeenCalled());
  });

  it('pauses when hidden, re-uses the same instance when shown again, and releases the app', async () => {
    const store = mountLoader();
    store.visible = true;
    await flush();
    store.visible = false;
    await flush();
    expect(fakeAnimation.pause).toHaveBeenCalled();
    expect(appRoot.inert).toBe(false);
    expect(appRoot.hasAttribute('aria-busy')).toBe(false);

    store.visible = true;
    await flush();
    expect(createLoaderAnimation).toHaveBeenCalledTimes(1);
  });

  it('shows a static frame instead of animating when reduced motion is preferred', async () => {
    setReducedMotion(true);
    const store = mountLoader();
    store.visible = true;
    await vi.waitFor(() => expect(fakeAnimation.goToAndStop).toHaveBeenCalledWith(100, true));
    expect(fakeAnimation.play).not.toHaveBeenCalled();
  });

  it('falls back to a lightweight indicator when the animation cannot load', async () => {
    createLoaderAnimation.mockRejectedValueOnce(new Error('chunk failed'));
    const store = mountLoader();
    store.visible = true;
    await flush();
    expect(overlay().querySelector('.app-blocking-loader__fallback')).not.toBeNull();
    expect(overlay().textContent).toContain('لطفا منتظر بمانید');
  });

  it('destroys the animation and releases the app on unmount', async () => {
    const store = mountLoader();
    store.visible = true;
    await flush();
    wrapper!.unmount();
    wrapper = null;
    expect(fakeAnimation.destroy).toHaveBeenCalled();
    expect(appRoot.inert).toBe(false);
  });
});
