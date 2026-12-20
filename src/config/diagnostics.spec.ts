import { describe, expect, it } from 'vitest';
import { createRuntimeConfig, RuntimeConfigurationError, type RuntimeEnvironment } from './schema';
import { describeConfigurationError } from './diagnostics';

const valid = (overrides: Partial<RuntimeEnvironment> = {}): RuntimeEnvironment => ({
  DEV: true,
  PROD: false,
  TEST: false,
  VITE_API_BASE_URL: 'http://localhost:8080',
  VITE_AUTH_MODE: 'demo',
  ...overrides
});

const captured = (env: RuntimeEnvironment): RuntimeConfigurationError => {
  try {
    createRuntimeConfig(env);
  } catch (error) {
    if (error instanceof RuntimeConfigurationError) return error;
    throw error;
  }
  throw new Error('expected a RuntimeConfigurationError');
};

describe('RuntimeConfigurationError details', () => {
  it('accepts a valid configuration', () => {
    expect(() => createRuntimeConfig(valid())).not.toThrow();
  });

  it('identifies a missing key', () => {
    expect(captured(valid({ VITE_API_BASE_URL: undefined }))).toMatchObject({ key: 'VITE_API_BASE_URL', reason: 'missing' });
  });

  it('identifies an invalid URL', () => {
    expect(captured(valid({ VITE_API_BASE_URL: 'not-a-url' }))).toMatchObject({ key: 'VITE_API_BASE_URL', reason: 'invalid-url' });
  });

  it('identifies an invalid auth mode', () => {
    expect(captured(valid({ VITE_AUTH_MODE: 'basic' }))).toMatchObject({ key: 'VITE_AUTH_MODE', reason: 'invalid-value' });
  });

  it('identifies demo authentication in production', () => {
    expect(captured(valid({ PROD: true, DEV: false }))).toMatchObject({ key: 'VITE_AUTH_MODE', reason: 'not-allowed' });
  });

  it('keeps the original English message for build output', () => {
    expect(captured(valid({ VITE_API_BASE_URL: undefined })).message).toBe('Missing required runtime configuration: VITE_API_BASE_URL');
  });
});

describe('describeConfigurationError', () => {
  it('names the missing key and the mode file in development (Persian)', () => {
    const text = describeConfigurationError(captured(valid({ VITE_API_BASE_URL: undefined })), { dev: true, mode: 'dev' });
    expect(text).toContain('VITE_API_BASE_URL');
    expect(text).toContain('.env.dev');
    expect(text).toMatch(/[؀-ۿ]/);
  });

  it('never echoes the configured value', () => {
    const text = describeConfigurationError(captured(valid({ VITE_API_BASE_URL: 'secret-host-value' })), { dev: true, mode: 'dev' });
    expect(text).toContain('VITE_API_BASE_URL');
    expect(text).not.toContain('secret-host-value');
  });

  it('lists allowed auth modes for an invalid auth mode', () => {
    const text = describeConfigurationError(captured(valid({ VITE_AUTH_MODE: 'basic' })), { dev: true, mode: 'dev' });
    expect(text).toContain('demo');
    expect(text).toContain('keycloak');
    expect(text).not.toContain('basic');
  });

  it('stays generic in production (no keys or file hints)', () => {
    const text = describeConfigurationError(captured(valid({ VITE_API_BASE_URL: undefined })), { dev: false, mode: 'live' });
    expect(text).not.toContain('VITE_');
    expect(text).not.toContain('.env');
    expect(text).toMatch(/[؀-ۿ]/);
  });
});
