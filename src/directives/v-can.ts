import type { DirectiveBinding } from 'vue';
import { useAccessStore } from '@/stores/access';

/**
 * v-can — render an element only if the user holds the given permission(s).
 *
 *   <v-btn v-can="'<permission>'">…</v-btn>
 *   <div v-can="['<permission-a>', '<permission-b>']">…</div>
 *
 * A single string requires that permission; an array passes if ANY is held.
 * When not allowed the element is removed from the DOM. Undefined requirements
 * are public. Decisions use UI_VISIBILITY_POLICY (docs/architecture/PERMISSIONS.md).
 */
function allowed(value: string | string[] | undefined): boolean {
  const access = useAccessStore();
  access.ensureLoaded();
  return Array.isArray(value) ? access.canAccessAny(value) : access.canAccessApi(value);
}

export default {
  mounted(el: HTMLElement, binding: DirectiveBinding<string | string[]>) {
    if (!allowed(binding.value)) {
      el.remove();
    }
  }
};
