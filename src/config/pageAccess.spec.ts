import { describe, expect, it } from 'vitest';
import { PAGE_REQUIRED_PERMISSION, requiredPermissionFor } from './pageAccess';

describe('requiredPermissionFor', () => {
  it('returns the mapped requirement for an exact path', () => {
    for (const [path, requirement] of Object.entries(PAGE_REQUIRED_PERMISSION)) {
      expect(requiredPermissionFor(path)).toEqual(requirement);
    }
  });

  it('applies a section requirement to nested paths (regression: nested routes were ungated)', () => {
    expect(requiredPermissionFor('/facilities/123')).toEqual(PAGE_REQUIRED_PERMISSION['/facilities']);
    expect(requiredPermissionFor('/facilities/123/edit')).toEqual(PAGE_REQUIRED_PERMISSION['/facilities']);
    expect(requiredPermissionFor('/facilities/')).toEqual(PAGE_REQUIRED_PERMISSION['/facilities']);
  });

  it('matches on segment boundaries only', () => {
    expect(requiredPermissionFor('/facilities-archive')).toBeUndefined();
    expect(requiredPermissionFor('/smsx')).toBeUndefined();
  });

  it('leaves unmapped paths without a requirement', () => {
    expect(requiredPermissionFor('/')).toBeUndefined();
    expect(requiredPermissionFor('/components')).toBeUndefined();
    expect(requiredPermissionFor(undefined)).toBeUndefined();
  });
});
