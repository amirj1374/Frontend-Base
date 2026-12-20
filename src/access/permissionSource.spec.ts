import { describe, expect, it } from 'vitest';
import {
  createAsyncPermissionSource,
  createClaimPermissionSource,
  createStaticPermissionSource,
  normalizePermissionList,
  type PermissionSourceContext
} from './permissionSource';
import {
  createApplicationPermissionSource,
  createDemoPermissionSource,
  DEMO_GRANT_ALL_SOURCE,
  PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE
} from './sources';

// Synthetic claims and permissions — infrastructure fixtures, not production contracts.
const contextWith = (claims: Record<string, unknown> | null): PermissionSourceContext => ({
  getAccessToken: () => (claims ? 'synthetic-token' : null),
  getTokenClaims: () => claims
});

describe('normalizePermissionList', () => {
  it('keeps unique non-empty strings and rejects anything else', () => {
    expect(normalizePermissionList(['perm:a', 'perm:a', '', '  ', 7, null, 'perm:b'])).toEqual(['perm:a', 'perm:b']);
    expect(normalizePermissionList('perm:a')).toEqual([]);
    expect(normalizePermissionList(undefined)).toEqual([]);
    expect(normalizePermissionList({ 0: 'perm:a' })).toEqual([]);
  });
});

describe('permission source adapters', () => {
  it('static source returns its fixed list', async () => {
    await expect(createStaticPermissionSource('s', ['perm:a']).load(contextWith(null))).resolves.toEqual(['perm:a']);
  });

  it('claim source reads the selected claim and grants nothing when it is missing or malformed', async () => {
    const source = createClaimPermissionSource('c', (claims) => (claims.custom as { list?: unknown })?.list);
    await expect(source.load(contextWith({ custom: { list: ['perm:a'] } }))).resolves.toEqual(['perm:a']);
    await expect(source.load(contextWith({ custom: { list: 'perm:a' } }))).resolves.toEqual([]);
    await expect(source.load(contextWith({}))).resolves.toEqual([]);
    await expect(source.load(contextWith(null))).resolves.toEqual([]);
  });

  it('async source normalizes results and propagates failures', async () => {
    await expect(createAsyncPermissionSource('a', async () => ['perm:a', 3]).load(contextWith(null))).resolves.toEqual(['perm:a']);
    await expect(
      createAsyncPermissionSource('a', async () => {
        throw new Error('down');
      }).load(contextWith(null))
    ).rejects.toThrow('down');
  });

  it('async source receives the context (e.g. to call a backend with the current token)', async () => {
    const source = createAsyncPermissionSource('a', async (context) => [`perm:${context.getAccessToken()}`]);
    await expect(source.load(contextWith({}))).resolves.toEqual(['perm:synthetic-token']);
  });
});

describe('application permission source (integration point)', () => {
  it('switches sources by mode: provisional claim mapping for keycloak, demo source for demo', () => {
    expect(createApplicationPermissionSource('keycloak')).toBe(PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE);
    expect(createApplicationPermissionSource('keycloak', '*')).toBe(PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE);
    expect(createApplicationPermissionSource('demo')).toBe(DEMO_GRANT_ALL_SOURCE);
  });

  it('the keycloak source can never grant everything', () => {
    expect(PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE.grantsAll).toBeFalsy();
  });

  it('preserves the pre-existing claim location without interpreting its values', async () => {
    const claims = { resource_access: { VOSOOL: { roles: ['perm:synthetic-1', 'perm:synthetic-2'] } } };
    await expect(PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE.load(contextWith(claims))).resolves.toEqual([
      'perm:synthetic-1',
      'perm:synthetic-2'
    ]);
    await expect(PROVISIONAL_KEYCLOAK_PERMISSION_SOURCE.load(contextWith({ sub: 'x' }))).resolves.toEqual([]);
  });

  it('demo grants everything by default and a synthetic list when configured', async () => {
    expect(createDemoPermissionSource(undefined)).toBe(DEMO_GRANT_ALL_SOURCE);
    expect(createDemoPermissionSource(' * ')).toBe(DEMO_GRANT_ALL_SOURCE);
    expect(DEMO_GRANT_ALL_SOURCE.grantsAll).toBe(true);
    const limited = createDemoPermissionSource('demo:a, demo:b');
    expect(limited.grantsAll).toBeFalsy();
    await expect(limited.load(contextWith(null))).resolves.toEqual(['demo:a', 'demo:b']);
  });
});
