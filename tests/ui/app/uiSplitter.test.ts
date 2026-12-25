/** Two parts with a line between them that is dragged or moved with the keys. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { shareAt, shareForKey, holdSplitter } = await import('../../../packages/ui/jsx/lib/splitAt');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const RANGE = { min: 20, max: 60 };

describe('the share for a point', () => {
  test('is the whole percent of the way along, kept within the least and the most', () => {
    const line = { start: 100, size: 400 };
    expect(shareAt(300, line, RANGE)).toBe(50);
    expect(shareAt(233, line, RANGE)).toBe(33);
    expect(shareAt(0, line, RANGE)).toBe(20);
    expect(shareAt(900, line, RANGE)).toBe(60);
  });
  test('with no room at all it is the least', () => {
    expect(shareAt(10, { start: 0, size: 0 }, RANGE)).toBe(20);
  });
});

describe('the share after a key', () => {
  const side = { ...RANGE, value: 30, vertical: false };
  const stack = { ...side, vertical: true };
  test('the arrows of its direction take or give two percent, the other way where text runs to the left', () => {
    expect([shareForKey('ArrowLeft', side, false), shareForKey('ArrowRight', side, false)]).toEqual(
      [28, 32],
    );
    expect([shareForKey('ArrowLeft', side, true), shareForKey('ArrowRight', side, true)]).toEqual([
      32, 28,
    ]);
    expect([shareForKey('ArrowUp', stack, false), shareForKey('ArrowDown', stack, true)]).toEqual([
      28, 32,
    ]);
  });
  test('the arrows of the other direction, and other keys, are not its own', () => {
    expect(shareForKey('ArrowUp', side, false)).toBeUndefined();
    expect(shareForKey('ArrowLeft', stack, false)).toBeUndefined();
    expect(shareForKey('a', side, false)).toBeUndefined();
  });
  test('Home and End go to the least and the most, and the arrows stop there', () => {
    expect([shareForKey('Home', side, false), shareForKey('End', side, false)]).toEqual([20, 60]);
    expect(shareForKey('ArrowLeft', { ...side, value: 21 }, false)).toBe(20);
    expect(shareForKey('ArrowRight', { ...side, value: 59 }, false)).toBe(60);
  });
});

describe('a handle that is held', () => {
  const pointer = (
    type: string,
    at: Partial<Record<'clientX' | 'clientY' | 'button' | 'pointerId', number>>,
  ) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button: 0,
      pointerId: 1,
      ...at,
    });
  function hold(vertical = false, direction = 'ltr') {
    const box = document.createElement('div');
    const handle = document.createElement('div');
    handle.tabIndex = 0;
    handle.style.direction = direction;
    box.append(handle);
    document.body.append(box);
    box.getBoundingClientRect = () => new DOMRect(100, 50, 400, 200);
    const captured: number[] = [];
    handle.setPointerCapture = (id: number) => void captured.push(id);
    const split = { ...RANGE, value: 30, vertical };
    const tell = mock((next: number): void => {
      split.value = next;
    });
    const letGo = holdSplitter(handle, () => split, tell);
    return { box, handle, tell, letGo, captured };
  }
  afterEach(() => document.body.replaceChildren());

  test('a drag with the main button moves the line to the pointer, and tells only a change', () => {
    const { handle, tell, captured } = hold();
    const down = pointer('pointerdown', { clientX: 220 });
    handle.dispatchEvent(down);
    expect([down.defaultPrevented, captured, document.activeElement === handle]).toEqual([
      true,
      [1],
      true,
    ]);
    handle.dispatchEvent(pointer('pointermove', { clientX: 300 }));
    handle.dispatchEvent(pointer('pointermove', { clientX: 301 }));
    expect(tell.mock.calls).toEqual([[50]]);
    handle.dispatchEvent(pointer('pointerup', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 200 }));
    expect(tell).toHaveBeenCalledTimes(1);
  });
  test('one above the other goes by the height; text to the left counts from the right edge', () => {
    const stacked = hold(true);
    stacked.handle.dispatchEvent(pointer('pointerdown', {}));
    stacked.handle.dispatchEvent(pointer('pointermove', { clientY: 150 }));
    expect(stacked.tell.mock.calls).toEqual([[50]]);
    const rtl = hold(false, 'rtl');
    rtl.handle.dispatchEvent(pointer('pointerdown', {}));
    rtl.handle.dispatchEvent(pointer('pointermove', { clientX: 340 }));
    expect(rtl.tell.mock.calls).toEqual([[40]]);
  });
  test('another button, another pointer and a move without a press do nothing', () => {
    const { handle, tell, captured } = hold();
    handle.dispatchEvent(pointer('pointermove', { clientX: 300 }));
    handle.dispatchEvent(pointer('pointerdown', { button: 2 }));
    expect(captured).toEqual([]);
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 300, pointerId: 2 }));
    handle.dispatchEvent(pointer('pointerup', { pointerId: 2 }));
    handle.dispatchEvent(pointer('pointercancel', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 300 }));
    expect(tell).not.toHaveBeenCalled();
  });
  test('a handle that is in nothing has no room to go by', () => {
    const { handle, tell } = hold();
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.remove();
    handle.dispatchEvent(pointer('pointermove', { clientX: 300 }));
    expect(tell).not.toHaveBeenCalled();
  });
  test('its keys move it and are its own; a key that changes nothing tells nothing', () => {
    const { handle, tell } = hold();
    const key = (k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      handle.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect([key('ArrowRight'), key('a'), key('Home'), key('Home')]).toEqual([
      true,
      false,
      true,
      true,
    ]);
    expect(tell.mock.calls).toEqual([[32], [20]]);
  });
  test('let go, it listens no more', () => {
    const { handle, tell, letGo } = hold();
    letGo();
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    handle.dispatchEvent(pointer('pointerdown', {}));
    handle.dispatchEvent(pointer('pointermove', { clientX: 300 }));
    expect(tell).not.toHaveBeenCalled();
  });
});

describe('the splitter', () => {
  const parts = { first: 'List', second: 'Chosen' };
  test('is two parts with a separator between, which says its share and its range', () => {
    draw(ui.Splitter, { label: 'Files', value: 30, onChange: mock(), ...parts, className: 'mine' });
    const [first, handle, second] = [...one('.soroe-splitter').children] as HTMLElement[];
    expect([first?.textContent, second?.textContent]).toEqual(['List', 'Chosen']);
    expect(first?.style.flexBasis).toBe('30%');
    expect(second?.className).toBe('soroe-part is-rest');
    expect(
      [
        'role',
        'tabindex',
        'aria-label',
        'aria-orientation',
        'aria-valuenow',
        'aria-valuemin',
        'aria-valuemax',
      ].map((name) => handle?.getAttribute(name)),
    ).toEqual(['separator', '0', 'Files', 'vertical', '30', '10', '90']);
    expect(one('.soroe-splitter').classList.contains('mine')).toBe(true);
  });
  test('a share out of the range is drawn at its end; one above the other says so', () => {
    draw(ui.Splitter, {
      label: 'Files',
      value: 95,
      max: 60,
      vertical: true,
      onChange: mock(),
      ...parts,
    });
    expect(one('[role="separator"]').getAttribute('aria-valuenow')).toBe('60');
    expect(one('[role="separator"]').getAttribute('aria-orientation')).toBe('horizontal');
    expect(one('.soroe-splitter').classList.contains('is-vertical')).toBe(true);
  });
  test('a key on the handle tells the app the new share', async () => {
    const onChange = mock((_value: number): void => undefined);
    draw(ui.Splitter, { label: 'Files', value: 30, onChange, ...parts });
    await flush(60);
    one('[role="separator"]').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(onChange.mock.calls).toEqual([[32]]);
    expect(all('[role="separator"]')).toHaveLength(1);
  });
});
