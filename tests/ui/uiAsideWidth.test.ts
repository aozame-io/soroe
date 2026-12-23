/** How wide the part at the end of the layout of an app is: the numbers, and the handle at its edge. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../dom';

setupDom();
const { widthAt, widthForKey, widthWithin, holdAsideWidth } =
  await import('../../packages/ui/jsx/lib/asideWidth');

const LIMITS = { min: 240, max: 640 };

describe('how wide the part at the end is', () => {
  test('whole px, between the least and the most; the least wins where they cross', () => {
    expect([200, 300.4, 900].map((w) => widthWithin(w, LIMITS))).toEqual([240, 300, 640]);
    expect(widthWithin(300, { min: 240, max: 100 })).toBe(240);
  });
  test('as far as the pointer is from the edge it ends at', () => {
    const box = { left: 600, right: 1000 };
    expect(widthAt(700, box, LIMITS, false)).toBe(300);
    expect(widthAt(100, box, LIMITS, false)).toBe(640);
    // Text to the left: the part is at the left, and ends at the left edge
    expect(widthAt(900, { left: 0, right: 400 }, LIMITS, true)).toBe(640);
    expect(widthAt(300, { left: 0, right: 400 }, LIMITS, true)).toBe(300);
  });
  test('the arrow towards the content makes it wider, Home and End go to the ends', () => {
    const keys = (isRtl: boolean) =>
      ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'a'].map((k) =>
        widthForKey(k, 320, LIMITS, isRtl),
      );
    expect(keys(false)).toEqual([336, 304, 240, 640, undefined]);
    expect(keys(true)).toEqual([304, 336, 240, 640, undefined]);
    expect(widthForKey('ArrowLeft', 636, LIMITS, false)).toBe(640);
  });
});

describe('the handle at its edge', () => {
  const pointer = (type: string, at: PointerEventInit): PointerEvent =>
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, ...at });
  function hold(direction = 'ltr') {
    const box = document.createElement('div');
    const handle = document.createElement('div');
    handle.tabIndex = 0;
    handle.style.direction = direction;
    box.append(handle);
    document.body.append(box);
    box.getBoundingClientRect = () => new DOMRect(600, 0, 400, 200);
    const captured: number[] = [];
    handle.setPointerCapture = (id: number) => void captured.push(id);
    const size = { ...LIMITS, width: 400 };
    const tell = mock((next: number): void => {
      size.width = next;
    });
    const letGo = holdAsideWidth(handle, () => size, tell);
    return { box, handle, tell, letGo, captured };
  }
  afterEach(() => document.body.replaceChildren());

  test('a drag with the main button follows the pointer, and tells only a change', () => {
    const { handle, tell, captured } = hold();
    const down = pointer('pointerdown', { clientX: 600 });
    handle.dispatchEvent(down);
    expect([down.defaultPrevented, captured, document.activeElement === handle]).toEqual([
      true,
      [1],
      true,
    ]);
    handle.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    handle.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    expect(tell.mock.calls).toEqual([[500]]);
    handle.dispatchEvent(pointer('pointerup', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 700 }));
    expect(tell).toHaveBeenCalledTimes(1);
  });
  test('text to the left counts from the left edge', () => {
    const { handle, tell } = hold('rtl');
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 900 }));
    expect(tell.mock.calls).toEqual([[300]]);
  });
  test('another button, another pointer and a move without a press do nothing', () => {
    const { handle, tell, captured } = hold();
    handle.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    handle.dispatchEvent(pointer('pointerdown', { button: 2 }));
    expect(captured).toEqual([]);
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 500, pointerId: 2 }));
    handle.dispatchEvent(pointer('pointerup', { pointerId: 2 }));
    handle.dispatchEvent(pointer('pointercancel', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    expect(tell).not.toHaveBeenCalled();
  });
  test('a handle that is in nothing has no room to go by', () => {
    const { handle, tell } = hold();
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.remove();
    handle.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    expect(tell).not.toHaveBeenCalled();
  });
  test('its keys are its own; a key that changes nothing tells nothing; let go, it is quiet', () => {
    const { handle, tell, letGo } = hold();
    const key = (k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      handle.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect([key('ArrowLeft'), key('a'), key('End'), key('End')]).toEqual([true, false, true, true]);
    expect(tell.mock.calls).toEqual([[416], [640]]);
    letGo();
    key('Home');
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 700 }));
    expect(tell).toHaveBeenCalledTimes(2);
  });
});
