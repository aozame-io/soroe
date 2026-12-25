/** Fingers, the mouse and the wheel on the picture. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { watchHands } from '../src/hands';

setupDom();
let box: HTMLElement;
let stop = (): void => undefined;
const heard = {
  onTurn: mock(),
  onMove: mock(),
  onZoom: mock(),
  onPick: mock(),
  onPress: mock(),
  onRest: mock(),
};

beforeEach(() => {
  Object.values(heard).forEach((each) => {
    each.mockClear();
  });
  box = document.createElement('div');
  box.tabIndex = 0;
  box.setPointerCapture = () => undefined;
  document.body.append(box);
  stop = watchHands(box, heard);
});
afterEach(() => {
  stop();
  box.remove();
});

const pointer = (type: string, x: number, y: number, more: PointerEventInit = {}): void => {
  box.dispatchEvent(
    new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, button: 0, ...more }),
  );
};
const wheel = (init: WheelEventInit): WheelEvent => {
  const event = new WheelEvent('wheel', { cancelable: true, ...init });
  // happy-dom leaves it out
  Object.defineProperty(event, 'ctrlKey', { value: init.ctrlKey ?? false });
  box.dispatchEvent(event);
  return event;
};

describe('a hand', () => {
  test('turns with one finger', () => {
    pointer('pointermove', 5, 5);
    pointer('pointerdown', 10, 10);
    pointer('pointermove', 30, 5);
    pointer('pointerup', 30, 5);
    pointer('pointermove', 50, 5);
    expect(heard.onTurn.mock.calls).toEqual([[{ x: 20, y: -5 }]]);
    expect(heard.onRest).toHaveBeenCalledTimes(1);
  });
  test('presses a place when it stays there, but for a tremble', () => {
    box.getBoundingClientRect = () => new DOMRect(100, 50, 400, 300);
    pointer('pointerdown', 110, 70);
    pointer('pointermove', 112, 71);
    pointer('pointerup', 112, 71);
    expect(heard.onPress.mock.calls).toEqual([[{ x: 10, y: 20 }]]);
    // Moved, with Shift, with the right button, with two fingers, or taken by the page
    pointer('pointerdown', 110, 70);
    pointer('pointermove', 130, 70);
    pointer('pointermove', 110, 70);
    pointer('pointerup', 110, 70);
    [{ shiftKey: true }, { button: 2 }].forEach((more) => {
      pointer('pointerdown', 110, 70, more);
      pointer('pointerup', 110, 70);
    });
    pointer('pointerdown', 110, 70);
    pointer('pointerdown', 150, 70, { pointerId: 2 });
    pointer('pointerup', 150, 70, { pointerId: 2 });
    pointer('pointerup', 110, 70);
    pointer('pointerdown', 110, 70);
    pointer('pointercancel', 110, 70);
    expect(heard.onPress).toHaveBeenCalledTimes(1);
  });
  test('moves with Shift or the right button, which then opens no menu', () => {
    const menu = (): boolean =>
      box.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true }));
    pointer('pointerdown', 0, 0, { button: 2 });
    pointer('pointerup', 0, 0);
    expect(menu()).toBe(true);
    pointer('pointerdown', 0, 0, { button: 2 });
    pointer('pointermove', 4, 0);
    pointer('pointerup', 4, 0);
    expect(menu()).toBe(false);
    pointer('pointerdown', 0, 0, { shiftKey: true });
    pointer('pointermove', 0, 7);
    expect(heard.onMove.mock.calls).toEqual([[{ x: 4, y: 0 }], [{ x: 0, y: 7 }]]);
    expect(heard.onTurn).not.toHaveBeenCalled();
  });
  test('brings it nearer with two fingers, and moves it with them', () => {
    pointer('pointerdown', 0, 0);
    pointer('pointerdown', 100, 0, { pointerId: 2 });
    pointer('pointermove', 200, 0, { pointerId: 2 });
    expect(heard.onZoom.mock.calls).toEqual([[2]]);
    expect(heard.onMove.mock.calls).toEqual([[{ x: 50, y: 0 }]]);
    pointer('pointercancel', 200, 0, { pointerId: 2 });
    expect(heard.onRest).not.toHaveBeenCalled();
    pointer('pointerup', 0, 0);
    expect(heard.onRest).toHaveBeenCalledTimes(1);
  });
  test('picks a place with two presses', () => {
    box.dispatchEvent(new MouseEvent('dblclick', { clientX: 12, clientY: 34 }));
    expect(heard.onPick.mock.calls).toEqual([[{ x: 12, y: 34 }]]);
  });
});

describe('the wheel', () => {
  test('scrolls the page until the model has the focus', () => {
    expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(false);
    expect(heard.onZoom).not.toHaveBeenCalled();
    box.focus();
    expect(wheel({ deltaY: -100 }).defaultPrevented).toBe(true);
    expect(heard.onZoom.mock.calls[0]?.[0]).toBeGreaterThan(1);
  });
  test('with Ctrl, which is a pinch on a trackpad, always zooms', () => {
    expect(wheel({ deltaY: 10, ctrlKey: true }).defaultPrevented).toBe(true);
    expect(heard.onZoom.mock.calls[0]?.[0]).toBeLessThan(1);
  });
  test('counts lines as what they are high', () => {
    box.focus();
    wheel({ deltaY: 3, deltaMode: 1 });
    wheel({ deltaY: 48 });
    expect(heard.onZoom.mock.calls[0]).toEqual(heard.onZoom.mock.calls[1]);
  });
});
