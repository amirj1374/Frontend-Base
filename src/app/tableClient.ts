import type { App } from 'vue';
import { UiKitPlugin } from '@amirjalili1374/ui-kit/runtime';
import { readResponseMessage } from '@/errors/responseMessage';
import axiosInstance from '@/services/axiosInstance';

export function installTableClient(app: App) {
  app.provide(UiKitPlugin.tableReadMessageKey, readResponseMessage);
  app.provide(UiKitPlugin.tableClientKey, axiosInstance);
}
