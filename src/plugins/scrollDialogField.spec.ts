import { describe, expect, it } from 'vitest';
import { scrollDialogField } from './scrollDialogField';

function dialog() {
  const overlay = document.createElement('div');
  overlay.innerHTML =
    '<div class="adaptive-dialog"><div class="v-card-text"><div class="v-text-field"><input inputmode="decimal" value="110"></div></div></div>';
  const body = overlay.querySelector<HTMLElement>('.v-card-text')!;
  const input = overlay.querySelector('input')!;
  Object.defineProperties(body, { clientHeight: { value: 300 }, scrollHeight: { value: 1500 } });
  overlay.addEventListener('wheel', scrollDialogField, true);
  function wheel(init: WheelEventInit = {}) {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 90, ...init });
    // happy-dom implements WheelEvent on UIEvent and drops keyboard modifiers.
    if (init.ctrlKey) Object.defineProperty(event, 'ctrlKey', { value: true });
    input.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { body, input, wheel };
}
describe('wheel over dialog fields', () => {
  it('scrolls the body in both directions without changing the coverage ratio', () => {
    const { body, input, wheel } = dialog();
    expect(wheel()).toBe(true);
    expect(body.scrollTop).toBe(90);
    expect(wheel({ deltaY: -40 })).toBe(true);
    expect(body.scrollTop).toBe(50);
    expect(input.value).toBe('110');
  });
  it('leaves zoom, horizontal gestures, menus and multiline fields alone', () => {
    const { body, input, wheel } = dialog();
    expect(wheel({ ctrlKey: true })).toBe(false);
    expect(wheel({ deltaX: 120 })).toBe(false);
    input.parentElement!.classList.add('v-textarea');
    expect(wheel()).toBe(false);
    input.parentElement!.className = 'v-text-field v-menu';
    expect(wheel()).toBe(false);
    expect(body.scrollTop).toBe(0);
  });
});
