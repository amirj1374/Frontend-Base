import { createApp, type Plugin } from 'vue';
import { createPinia } from 'pinia';
import vuetify from '@/plugins/vuetify';
import { normalizeAppError } from '@/errors/appError';
import { describeFatalError } from '@/errors/fatalErrorContent';
import { messages } from '@/messages';

export async function mountFatalError(error: unknown): Promise<void> {
  const normalized = normalizeAppError(error, 'initialization');
  const target = document.getElementById('app');
  if (!target) return;
  target.replaceChildren();

  try {
    const { default: Error401Page } = await import('@/views/pages/maintenance/error/Error401Page.vue');
    const errorApp = createApp(Error401Page as never, { error: normalized.message, kind: normalized.kind });
    // See registerStatePlugin: local linked packages can duplicate Vue's
    // structural Plugin type even though Pinia remains a valid runtime plugin.
    errorApp.use(createPinia() as unknown as Plugin);
    errorApp.use(vuetify);
    errorApp.mount('#app');
  } catch {
    const container = document.createElement('main');
    container.setAttribute('role', 'alert');
    container.setAttribute('dir', 'rtl');
    const content = describeFatalError(normalized.kind);
    const heading = document.createElement('h1');
    heading.textContent = content.title;
    const message = document.createElement('p');
    message.textContent = normalized.message || content.fallbackDetail;
    container.append(heading, message);
    if (content.retryable) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = messages.errors.retry;
      retry.addEventListener('click', () => window.location.reload());
      container.append(retry);
    }
    target.append(container);
  }
}
