import { afterEach, describe, expect, it, vi } from 'vitest';
import { evaluateAccess, ROUTE_ACCESS_POLICY, UI_VISIBILITY_POLICY, type AccessSnapshot } from './policy';

// Synthetic permission strings — not production contracts.
const ready = (permissions: string[]): AccessSnapshot => ({ status: 'ready', permissions });

describe('access policy', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('keeps normal any/all behavior when the development flag is absent', () => {
    vi.stubEnv('VITE_DEV_PERMISSION_BYPASS', 'false');
    expect(evaluateAccess(ready(['perm:one']), ['perm:one', 'perm:two'])).toBe(true);
    expect(evaluateAccess(ready(['perm:one']), ['perm:one', 'perm:two'], { mode: 'all' })).toBe(false);
  });

  it('allows single, any, and all checks when explicitly enabled during development', () => {
    vi.stubEnv('VITE_DEV_PERMISSION_BYPASS', 'true');
    const snapshot = ready([]);
    expect(evaluateAccess(snapshot, 'perm:restricted')).toBe(true);
    expect(evaluateAccess(snapshot, ['perm:one', 'perm:two'])).toBe(true);
    expect(evaluateAccess(snapshot, ['perm:one', 'perm:two'], { mode: 'all' })).toBe(true);
  });

  it('treats missing requirements as public in every state', () => {
    for (const status of ['idle', 'loading', 'ready', 'error'] as const) {
      expect(evaluateAccess({ status, permissions: [] }, undefined, ROUTE_ACCESS_POLICY)).toBe(true);
      expect(evaluateAccess({ status, permissions: [] }, [], ROUTE_ACCESS_POLICY)).toBe(true);
    }
  });

  it('fails closed for protected routes while unresolved, empty, or failed', () => {
    expect(evaluateAccess({ status: 'idle', permissions: [] }, 'perm:x', ROUTE_ACCESS_POLICY)).toBe(false);
    expect(evaluateAccess({ status: 'loading', permissions: [] }, 'perm:x', ROUTE_ACCESS_POLICY)).toBe(false);
    expect(evaluateAccess(ready([]), 'perm:x', ROUTE_ACCESS_POLICY)).toBe(false);
    expect(evaluateAccess({ status: 'error', permissions: [] }, 'perm:x', ROUTE_ACCESS_POLICY)).toBe(false);
  });

  it('hides protected UI elements while permissions are unknown or empty (A6: unknown never grants)', () => {
    expect(evaluateAccess({ status: 'idle', permissions: [] }, 'perm:x', UI_VISIBILITY_POLICY)).toBe(false);
    expect(evaluateAccess({ status: 'loading', permissions: [] }, 'perm:x', UI_VISIBILITY_POLICY)).toBe(false);
    expect(evaluateAccess(ready([]), 'perm:x', UI_VISIBILITY_POLICY)).toBe(false);
    expect(evaluateAccess(ready(['perm:y']), 'perm:x', UI_VISIBILITY_POLICY)).toBe(false);
    expect(evaluateAccess(ready(['perm:x']), 'perm:x', UI_VISIBILITY_POLICY)).toBe(true);
    expect(evaluateAccess({ status: 'idle', permissions: [] }, 'perm:x')).toBe(false);
  });

  it('never grants access when the permission source failed, unless a caller explicitly opts in', () => {
    const failed: AccessSnapshot = { status: 'error', permissions: ['perm:x'] };
    expect(evaluateAccess(failed, 'perm:x')).toBe(false);
    expect(evaluateAccess(failed, 'perm:x', UI_VISIBILITY_POLICY)).toBe(false);
    expect(evaluateAccess(failed, 'perm:x', { failed: 'allow' })).toBe(true);
  });
});
