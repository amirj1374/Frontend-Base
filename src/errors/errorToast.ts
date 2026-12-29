import { readonly, ref } from 'vue';
import { normalizeAppError, type AppError } from './appError';
import { readResponseMessage } from './responseMessage';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';
const message = ref('');
const visible = ref(false);
const kind = ref<ToastKind>('info');
const sequence = ref(0);

/** Display caller-supplied text; UI text owned by the app belongs in messages.ts. */
export function showToast(text: string, type: ToastKind = 'info'): void {
  if (!text.trim()) return;
  message.value = text;
  kind.value = type;
  sequence.value++;
  visible.value = true;
}

/** Show an optional top-level message from a successful Axios response. */
export function showResponseToast(response: { status: number; data: unknown }): boolean {
  if (response.status < 200 || response.status >= 300) return false;
  const text = readResponseMessage(response.data);
  if (!text) return false;
  showToast(text, 'success');
  return true;
}

/** Normalize an error and explicitly show its message; returns it for status/code handling. */
export function showErrorToast(error: unknown): AppError {
  const normalized = normalizeAppError(error);
  if (normalized.kind !== 'cancelled') showToast(normalized.message, 'error');
  return normalized;
}

export function dismissErrorToast(): void {
  visible.value = false;
}

export const errorToast = { message: readonly(message), visible: readonly(visible), kind: readonly(kind), sequence: readonly(sequence) };
