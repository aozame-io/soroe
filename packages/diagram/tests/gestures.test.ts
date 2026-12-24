/** The wheel, the second button, Space and two fingers, on an element that shows no diagram. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { holdGestures, type Drag, type Gestures, type Pressed } from '../src/canvas/gestures';
import type { View } from '../src/canvas/view';

setupDom();
let element: HTMLElement;
let view: View;
let gestures: Gestures;
let seen: string[];

const drag = (name: string): Drag => ({
  move: ({ at }) => void seen.push(`${name} ${String(at.x)},${String(at.y)}`),
  end: (_, moved) => void seen.push(moved ? `${name} dropped` : `${name} clicked`),
  cancel: () => void seen.push(`${name} cancelled`),
});
beforeEach(() => {
  element = document.createElement('div');
  document.body.append(element);
  element.getBoundingClientRect = () => new DOMRect(10, 20, 400, 300);
  element.setPointerCapture = () => undefined;
  view = { x: 0, y: 0, scale: 1 };
  seen = [];
  gestures = holdGestures(element, {
    view: () => view,
    setView(next) {
      view = next;
    },
    press: () => drag('it'),
    hover: ({ at }: Pressed) => void seen.push(`over ${String(at.x)},${String(at.y)}`),
  });
});
afterEach(() => {
  gestures.destroy();
  element.remove();
});

const point = (type: string, x: number, y: number, more: PointerEventInit = {}): void => {
  element.dispatchEvent(
    new PointerEvent(type, { clientX: x + 10, clientY: y + 20, pointerId: 1, button: 0, ...more }),
  );
};
/** happy-dom leaves out what belongs to a mouse in a wheel event. */
const wheel = (init: Partial<WheelEvent>): boolean => {
  const event = new Event('wheel', { cancelable: true });
  const all = {
    deltaX: 0,
    deltaY: 0,
    deltaMode: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
  };
  for (const [name, value] of Object.entries({ ...all, clientX: 110, clientY: 120, ...init }))
    Object.defineProperty(event, name, { value });
  element.dispatchEvent(event);
  return event.defaultPrevented;
};
const space = (type: string): void => {
  element.dispatchEvent(new KeyboardEvent(type, { key: ' ' }));
};

describe('the wheel', () => {
  test('moves the sheet, sideways with Shift, and by lines where it says lines', () => {
    expect(wheel({ deltaX: 5, deltaY: 30 })).toBe(true);
    expect(view).toEqual({ x: 5, y: 30, scale: 1 });
    wheel({ deltaY: 10, shiftKey: true });
    expect(view).toEqual({ x: 15, y: 30, scale: 1 });
    wheel({ deltaY: 3, deltaMode: 1 });
    expect(view.y).toBe(78);
    wheel({ deltaY: 1, deltaMode: 2 });
    expect(view.y).toBe(478);
  });
  test('zooms with Ctrl or ⌘ around the pointer', () => {
    wheel({ deltaY: -10, ctrlKey: true });
    expect(view.scale).toBeCloseTo(Math.exp(0.1));
    // The place under the pointer, at 100,100, is the same one
    expect(view.x + 100 / view.scale).toBeCloseTo(100);
    wheel({ deltaY: 10, metaKey: true });
    expect(view.scale).toBeCloseTo(1);
  });
});

describe('the sheet is moved', () => {
  test('by the middle button', () => {
    point('pointerdown', 0, 0, { button: 1 });
    expect(element.dataset['panning']).toBe('');
    point('pointermove', 30, 10);
    point('pointerup', 30, 10);
    expect(view).toEqual({ x: -30, y: -10, scale: 1 });
    expect(element.dataset['panning']).toBeUndefined();
    expect(seen).toEqual([]);
  });
  test('with Space held, until it is let go or the drawing loses the keyboard', () => {
    space('keydown');
    point('pointerdown', 0, 0);
    point('pointermove', 30, 10);
    point('pointerup', 30, 10);
    expect(view.x).toBe(-30);
    space('keyup');
    point('pointerdown', 0, 0);
    point('pointerup', 0, 0);
    space('keydown');
    element.dispatchEvent(new Event('blur'));
    expect(element.dataset['hand']).toBeUndefined();
    point('pointerdown', 0, 0);
    point('pointerup', 0, 0);
    expect(seen).toEqual(['it clicked', 'it clicked']);
  });
});

test('a small shake is a click, and the third button does nothing', () => {
  point('pointerdown', 0, 0, { button: 2 });
  point('pointermove', 2, 1);
  point('pointerdown', 0, 0);
  point('pointermove', 2, 1);
  point('pointerup', 2, 1);
  expect(seen).toEqual(['over 2,1', 'it clicked']);
});

describe('two fingers', () => {
  const finger = (pointerId: number): PointerEventInit => ({ pointerId, pointerType: 'touch' });
  test('zoom by as much as they move apart, and take back what one of them had begun', () => {
    point('pointerdown', 100, 100, finger(1));
    point('pointermove', 100, 120, finger(1));
    point('pointerdown', 200, 120, finger(2));
    expect(seen).toEqual(['it 100,120', 'it cancelled']);
    point('pointermove', 300, 120, finger(2));
    expect(view.scale).toBe(2);
    // What was between them at 150 is between them now, at 200
    expect(view.x + 200 / view.scale).toBeCloseTo(150);
    point('pointerdown', 0, 0, finger(3));
    point('pointerup', 0, 0, finger(3));
    point('pointerup', 300, 120, finger(2));
    // The one that stays on the glass does nothing more
    const before = view;
    point('pointermove', 0, 0, finger(1));
    expect(view).toBe(before);
  });
  test('the browser takes the finger away', () => {
    point('pointerdown', 100, 100, finger(1));
    point('pointercancel', 100, 100, finger(1));
    expect(seen).toEqual(['it cancelled']);
    expect(gestures.cancel()).toBe(false);
  });
});
