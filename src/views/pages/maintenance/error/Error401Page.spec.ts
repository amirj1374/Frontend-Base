import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import Error401Page from './Error401Page.vue';
import { messages } from '@/messages';
import type { AppErrorKind } from '@/errors/appError';

// The page only reads `direction` from the UI Kit customizer; the package entry
// pulls CSS that Node cannot load in unit tests.
vi.mock('@amirjalili1374/ui-kit/runtime', () => ({ useCustomizerStore: () => ({ direction: 'rtl' }) }));

const mountPage = (props: { error?: unknown; kind?: AppErrorKind } = {}) =>
  mount(Error401Page, { props, global: { plugins: [createPinia(), createVuetify()] } });

const hasRetry = (wrapper: ReturnType<typeof mountPage>) =>
  wrapper.findAll('button').some((button) => button.text().includes(messages.errors.retry));

afterEach(() => vi.restoreAllMocks());

describe('Error401Page (fatal startup error view)', () => {
  it('renders the original authentication content and retry when no kind is given', () => {
    const wrapper = mountPage({ error: 'keycloak unreachable' });
    expect(wrapper.find('h1').text()).toBe(messages.errors.auth);
    expect(wrapper.text()).toContain(messages.errors.authUnavailable);
    expect(wrapper.text()).toContain('keycloak unreachable');
    expect(hasRetry(wrapper)).toBe(true);
  });

  it('renders configuration content without a retry action', () => {
    const wrapper = mountPage({ error: 'Missing required runtime configuration: VITE_X', kind: 'configuration' });
    expect(wrapper.find('h1').text()).toBe(messages.errors.fatal.configuration.title);
    expect(hasRetry(wrapper)).toBe(false);
    expect(wrapper.text()).toContain(messages.errors.backHome);
  });

  it('renders network content with retry', () => {
    const wrapper = mountPage({ kind: 'network' });
    expect(wrapper.find('h1').text()).toBe(messages.errors.fatal.network.title);
    expect(wrapper.text()).toContain(messages.errors.fatal.unknownDetail);
    expect(hasRetry(wrapper)).toBe(true);
  });

  it('does not write debug output to the console', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    mountPage({ error: new Error('boom'), kind: 'unknown' });
    expect(log).not.toHaveBeenCalled();
  });
});
