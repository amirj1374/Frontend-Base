import { inject, createApp, h, nextTick, ref, resolveComponent } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { UiKitPlugin as runtimePlugin, useUiKit as runtimeContext } from '@amirjalili1374/ui-kit/runtime';
import { UiKitPlugin, useUiKit } from '@amirjalili1374/ui-kit';
import axiosInstance from '@/services/axiosInstance';
import { registerApplicationPlugins } from './plugins';

vi.mock('@/router', () => ({ router: { install() {} } }));
vi.mock('@/router/watchRouteAccess', () => ({ watchRouteAccess: () => () => {} }));
vi.mock('@/errors/globalHandlers', () => ({ installGlobalErrorHandlers: vi.fn() }));
const loaded = vi.hoisted(() => vi.fn());
vi.mock('vue3-persian-datetime-picker', async (importOriginal) => {
  loaded();
  return importOriginal();
});

it('uses the app client only within the installed application', () => {
  const app = createApp({ render: () => null });
  expect(runtimePlugin).toBe(UiKitPlugin);
  expect(runtimeContext).toBe(useUiKit);
  const other = createApp({ render: () => null });
  const host = document.createElement('div');
  try {
    registerApplicationPlugins(app);
    app.mount(host);
    expect(app.component('PerfectScrollbar') ?? app.component('perfect-scrollbar')).toBeDefined();
    expect(app.component('BaseApexChart')).toBeDefined();
    expect(app.component('apexchart')).toBe(app.component('BaseApexChart'));
    const client = () => inject(UiKitPlugin.tableClientKey, null);
    expect(app.runWithContext(client)).toBe(axiosInstance);
    expect(other.runWithContext(client)).toBeNull();
  } finally {
    app.unmount();
  }
});

describe('global Persian date picker', () => {
  it('resolves the actual picker only on first render and reuses it', async () => {
    const visible = ref(false);
    const picker = ref<{ focus: () => void }>();
    const app = createApp({
      render: () => (visible.value ? h(resolveComponent('Vue3PersianDatetimePicker'), { ref: picker }) : null)
    });
    const host = document.createElement('div');
    document.body.appendChild(host);
    try {
      registerApplicationPlugins(app);
      app.mount(host);
      expect(loaded).not.toHaveBeenCalled();
      visible.value = true;
      await vi.waitFor(() => expect(picker.value?.focus).toBeTypeOf('function'), { timeout: 4000 });
      visible.value = false;
      await nextTick();
      expect(picker.value).toBeNull();
      visible.value = true;
      await nextTick();
      expect(picker.value?.focus).toBeTypeOf('function');
      expect(loaded).toHaveBeenCalledTimes(1);
    } finally {
      app.unmount();
      host.remove();
    }
  });
});
