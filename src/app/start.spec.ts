import { describe, expect, it, vi } from 'vitest';
import { startApplication } from './start';
import { RuntimeConfigurationError } from '@/config/schema';

describe('startApplication', () => {
  it('shows the fatal view when loading the app fails during module evaluation (e.g. invalid configuration)', async () => {
    const failure = new RuntimeConfigurationError('Missing required runtime configuration: VITE_API_BASE_URL', {
      key: 'VITE_API_BASE_URL',
      reason: 'missing'
    });
    const onFatal = vi.fn();
    await startApplication(() => Promise.reject(failure), onFatal);
    expect(onFatal).toHaveBeenCalledWith(failure);
  });

  it('shows the fatal view when bootstrap rejects', async () => {
    const failure = new Error('keycloak unavailable');
    const onFatal = vi.fn();
    await startApplication(async () => ({ bootstrapApplication: () => Promise.reject(failure) }), onFatal);
    expect(onFatal).toHaveBeenCalledWith(failure);
  });

  it('does not show the fatal view on success', async () => {
    const onFatal = vi.fn();
    const bootstrapApplication = vi.fn().mockResolvedValue({});
    await startApplication(async () => ({ bootstrapApplication }), onFatal);
    expect(bootstrapApplication).toHaveBeenCalledOnce();
    expect(onFatal).not.toHaveBeenCalled();
  });
});
