import { inject, type App } from 'vue';
import { UiKitPlugin } from '@/app/uiKitRuntime';
import axiosInstance from '@/services/axiosInstance';

// The registry before DX2 has no injection key. Never mutate the library-wide singleton.
const key = 'tableClientKey' in UiKitPlugin && typeof UiKitPlugin.tableClientKey === 'symbol' ? UiKitPlugin.tableClientKey : null;
export function installTableClient(app: App) {
  if (key) app.provide(key, axiosInstance);
}
// Old installations and isolated mounts still need the explicit prop.
export function useTableTransport() {
  return key && inject(key, null) ? {} : { axiosInstance };
}
