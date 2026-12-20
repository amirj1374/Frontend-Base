import { defineStore } from 'pinia';

/**
 * Application-level BLOCKING loader (the only global loading mechanism).
 *
 * Use it only for operations that must stop the user from interacting with the
 * whole screen (e.g. submitting a transaction). Tables, buttons and local
 * widgets use their own local loading state instead.
 *
 * Behaviour:
 * - Reference counted: concurrent operations share one overlay; it hides only
 *   when the last one finishes.
 * - Show delay: operations faster than SHOW_DELAY_MS never flash the overlay.
 * - Minimum visible time: once shown it stays MIN_VISIBLE_MS to avoid flicker.
 * - Every `begin()` returns an idempotent release; `run()` always releases in
 *   `finally`, so success, failure and cancellation all clean up.
 */
export const BLOCKING_LOADER_TIMING = Object.freeze({
  SHOW_DELAY_MS: 150,
  MIN_VISIBLE_MS: 400
});

let showTimer: ReturnType<typeof setTimeout> | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let shownAt = 0;

function clearTimers() {
  if (showTimer) clearTimeout(showTimer);
  if (hideTimer) clearTimeout(hideTimer);
  showTimer = null;
  hideTimer = null;
}

export const useBlockingLoaderStore = defineStore('blockingLoader', {
  state: () => ({
    /** Number of operations currently holding the loader. */
    pending: 0,
    /** Whether the overlay is displayed (after delay / minimum-time smoothing). */
    visible: false
  }),

  actions: {
    /** Starts a blocking operation. Call the returned function when it ends (extra calls are ignored). */
    begin(): () => void {
      this.pending++;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (!this.visible && !showTimer) {
        showTimer = setTimeout(() => {
          showTimer = null;
          if (this.pending > 0) {
            this.visible = true;
            shownAt = Date.now();
          }
        }, BLOCKING_LOADER_TIMING.SHOW_DELAY_MS);
      }
      let released = false;
      return () => {
        if (released) return;
        released = true;
        this.end();
      };
    },

    end() {
      this.pending = Math.max(0, this.pending - 1);
      if (this.pending > 0) return;
      if (showTimer) {
        clearTimeout(showTimer);
        showTimer = null;
      }
      if (!this.visible) return;
      const remaining = BLOCKING_LOADER_TIMING.MIN_VISIBLE_MS - (Date.now() - shownAt);
      if (remaining <= 0) {
        this.visible = false;
        return;
      }
      hideTimer = setTimeout(() => {
        hideTimer = null;
        if (this.pending === 0) this.visible = false;
      }, remaining);
    },

    /** Runs an operation while blocking the screen; always releases, then returns/throws its result. */
    async run<T>(operation: () => T | Promise<T>): Promise<T> {
      const release = this.begin();
      try {
        return await operation();
      } finally {
        release();
      }
    },

    /** Emergency reset (e.g. session end): hides the overlay and zeroes the counter. */
    reset() {
      clearTimers();
      this.pending = 0;
      this.visible = false;
    }
  }
});

/** Composable entry point for views and services. */
export function useBlockingLoader() {
  const store = useBlockingLoaderStore();
  return {
    run: store.run,
    begin: store.begin,
    isBlocking: () => store.visible
  };
}
