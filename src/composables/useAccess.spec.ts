import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { createStaticPermissionSource } from '@/access/permissionSource';
import { useAccessStore } from '@/stores/access';
import { useAccess } from './useAccess';

// Synthetic permissions only.
async function grant(permissions: string[]) {
  const store = useAccessStore();
  store.configure(createStaticPermissionSource('synthetic', permissions), {
    getAccessToken: () => null,
    getTokenClaims: () => null
  });
  await store.ensureLoaded();
}

describe('useAccess', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('can() reflects the granted permissions', async () => {
    await grant(['perm:view', 'perm:export']);
    const { can } = useAccess();
    expect(can('perm:view')).toBe(true);
    expect(can('perm:delete')).toBe(false);
    expect(can(undefined)).toBe(true); // public
  });

  it('allowedActions keeps only granted action keys', async () => {
    await grant(['perm:edit', 'perm:export']);
    const { allowedActions } = useAccess();
    const actions = allowedActions({
      edit: 'perm:edit',
      create: 'perm:create', // not granted
      delete: 'perm:delete' // not granted
    });
    expect(actions).toEqual(['edit']);
  });

  it('canAny passes when at least one permission is granted', async () => {
    await grant(['perm:alpha']);
    const { canAny } = useAccess();
    expect(canAny(['perm:alpha', 'perm:beta'])).toBe(true);
    expect(canAny(['perm:beta'])).toBe(false);
  });
});
