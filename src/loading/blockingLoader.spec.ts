import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { BLOCKING_LOADER_TIMING, useBlockingLoaderStore } from './blockingLoader';

const { SHOW_DELAY_MS, MIN_VISIBLE_MS } = BLOCKING_LOADER_TIMING;

describe('blocking loader store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });
  afterEach(() => {
    useBlockingLoaderStore().reset();
    vi.useRealTimers();
  });

  it('never shows the overlay for operations faster than the show delay', () => {
    const store = useBlockingLoaderStore();
    const release = store.begin();
    vi.advanceTimersByTime(SHOW_DELAY_MS - 1);
    release();
    vi.advanceTimersByTime(1000);
    expect(store.visible).toBe(false);
    expect(store.pending).toBe(0);
  });

  it('shows after the delay and stays for the minimum visible time to avoid flicker', () => {
    const store = useBlockingLoaderStore();
    const release = store.begin();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    expect(store.visible).toBe(true);
    release();
    expect(store.visible).toBe(true);
    vi.advanceTimersByTime(MIN_VISIBLE_MS - 1);
    expect(store.visible).toBe(true);
    vi.advanceTimersByTime(1);
    expect(store.visible).toBe(false);
  });

  it('shares one overlay between concurrent operations and hides after the last one', () => {
    const store = useBlockingLoaderStore();
    const first = store.begin();
    const second = store.begin();
    vi.advanceTimersByTime(SHOW_DELAY_MS + MIN_VISIBLE_MS);
    first();
    expect(store.visible).toBe(true);
    expect(store.pending).toBe(1);
    second();
    expect(store.visible).toBe(false);
  });

  it('ignores repeated releases of the same operation', () => {
    const store = useBlockingLoaderStore();
    const first = store.begin();
    const second = store.begin();
    first();
    first();
    expect(store.pending).toBe(1);
    second();
    expect(store.pending).toBe(0);
  });

  it('keeps the overlay when a new operation starts during the minimum visible time', () => {
    const store = useBlockingLoaderStore();
    const first = store.begin();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    first();
    const second = store.begin();
    vi.advanceTimersByTime(MIN_VISIBLE_MS * 2);
    expect(store.visible).toBe(true);
    second();
    expect(store.visible).toBe(false);
  });

  it('run() releases on success and on failure, returning or re-throwing the result', async () => {
    const store = useBlockingLoaderStore();
    await expect(store.run(async () => 'done')).resolves.toBe('done');
    expect(store.pending).toBe(0);
    await expect(
      store.run(async () => {
        throw new Error('failed');
      })
    ).rejects.toThrow('failed');
    expect(store.pending).toBe(0);
  });

  it('reset() clears a stuck state immediately', () => {
    const store = useBlockingLoaderStore();
    store.begin();
    vi.advanceTimersByTime(SHOW_DELAY_MS);
    store.reset();
    expect(store.visible).toBe(false);
    expect(store.pending).toBe(0);
  });
});
