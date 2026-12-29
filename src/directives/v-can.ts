import { shallowRef, watchEffect, type ObjectDirective } from 'vue';
import type { AccessRequirement } from '@/access/policy';
import { useAccessStore } from '@/stores/access';

// Keep the element in Vue's tree. AccessGate is preferable for content that must unmount.
function bindVisibility(el: HTMLElement, value: AccessRequirement) {
  const access = useAccessStore();
  const requirement = shallowRef(value);
  let saved: { display: string; priority: string; inert: boolean } | undefined;
  function apply() {
    if (access.evaluate(requirement.value)) {
      if (saved) {
        el.style.setProperty('display', saved.display, saved.priority);
        el.inert = saved.inert;
        saved = undefined;
      }
      return;
    }
    if (!saved || el.style.display !== 'none' || el.style.getPropertyPriority('display') !== 'important') {
      saved = { display: el.style.display, priority: el.style.getPropertyPriority('display'), inert: saved?.inert ?? el.inert };
    }
    el.inert = true;
    el.style.setProperty('display', 'none', 'important');
  }
  void access.ensureLoaded();
  const stop = watchEffect(apply, { flush: 'sync' });
  return {
    stop,
    update(next: AccessRequirement) {
      requirement.value = next;
      apply();
    }
  };
}
const bindings = new WeakMap<HTMLElement, ReturnType<typeof bindVisibility>>();
const vCan: ObjectDirective<HTMLElement, AccessRequirement> = {
  beforeMount(el, binding) {
    bindings.set(el, bindVisibility(el, binding.value));
  },
  updated(el, binding) {
    bindings.get(el)?.update(binding.value);
  },
  beforeUnmount(el) {
    bindings.get(el)?.stop();
    bindings.delete(el);
  }
};
export default vCan;
