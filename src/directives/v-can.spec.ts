import { createPinia, setActivePinia } from 'pinia';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, withDirectives } from 'vue';
import { describe, it, expect, vi } from 'vitest';
import { createStaticPermissionSource } from '@/access/permissionSource';
import { useAccessStore } from '@/stores/access';
import AccessGate from '@/components/common/AccessGate.vue';
import vCan from './v-can';

const context = { getTokenClaims: () => null, getAccessToken: () => null };
function setup() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const access = useAccessStore();
  async function grant(values: string[]) {
    access.configure(createStaticPermissionSource('test', values), context);
    await access.ensureLoaded();
    await nextTick();
  }
  const requirement = ref<string | string[] | undefined>('a');
  const render = () =>
    mount(
      defineComponent({
        setup: () => () => withDirectives(h('button', { style: 'display:inline-flex' }, 'action'), [[vCan, requirement.value]])
      }),
      { global: { plugins: [pinia] } }
    );
  return { access, grant, requirement, render, pinia };
}
describe('reactive permission visibility', () => {
  it('starts denied while loading, grants and revokes without replacing the element', async () => {
    const { access, render, grant } = setup();
    let complete!: () => void;
    access.configure(
      {
        id: 'slow',
        load: () =>
          new Promise((resolve) => {
            complete = () => resolve(['a']);
          })
      },
      context
    );
    const wrapper = render();
    const el = wrapper.element as HTMLElement;
    expect(el.style.display).toBe('none');
    expect(el.inert).toBe(true);
    complete();
    await access.ensureLoaded();
    expect(el.style.display).toBe('inline-flex');
    expect(el.inert).toBeFalsy();
    access.clear();
    expect(el.style.display).toBe('none');
    await grant(['a']);
    expect(el.style.display).toBe('inline-flex');
    expect(wrapper.element).toBe(el);
    wrapper.unmount();
    access.clear();
    expect(el.style.display).toBe('inline-flex');
  });
  it('reacts to binding changes, array updates, public requirements and errors', async () => {
    const { access, grant, render, requirement } = setup();
    await grant(['a']);
    const wrapper = render();
    const el = wrapper.element as HTMLElement;
    requirement.value = ['b'];
    await nextTick();
    expect(el.style.display).toBe('none');
    requirement.value.push('a');
    await nextTick();
    expect(el.style.display).toBe('inline-flex');
    access.configure(
      {
        id: 'failed',
        load: async () => {
          throw new Error('test');
        }
      },
      context
    );
    await access.ensureLoaded();
    expect(el.style.display).toBe('none');
    requirement.value = undefined;
    await nextTick();
    expect(el.style.display).toBe('inline-flex');
    wrapper.unmount();
  });
  it('mounts protected slot content only when granted and tears it down on logout', async () => {
    const { access, grant, pinia } = setup();
    await grant([]);
    const cleanup = vi.fn();
    const child = defineComponent({ unmounted: cleanup, render: () => h('span', 'allowed') });
    const wrapper = mount(AccessGate, {
      props: { requirement: ['a', 'b'] },
      slots: { default: () => h(child), fallback: 'denied' },
      global: { plugins: [pinia] }
    });
    expect(wrapper.text()).toBe('denied');
    await grant(['b']);
    expect(wrapper.text()).toBe('allowed');
    access.clear();
    await nextTick();
    expect(wrapper.text()).toBe('denied');
    expect(cleanup).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});
