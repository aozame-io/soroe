/** Fingers, the mouse and the wheel on the frame of a picture that is cut, and files that are dropped and pasted. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { followFingers } = await import('../../../packages/ui/jsx/lib/cropFingers');
const { pickFiles } = await import('../../../packages/ui/jsx/lib/pickFiles');

type Told = [string, ...unknown[]];

let frame: HTMLElement;
let told: Told[];
let stop: () => void;
beforeEach(() => {
  frame = document.createElement('div');
  // 200 wide and 100 high, 10 from the left and 20 from the top of the window
  frame.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100);
  document.body.append(frame);
  told = [];
  const round = (value: unknown): unknown =>
    typeof value === 'number' ? Math.round(value * 1000) / 1000 : value;
  const note =
    (name: string) =>
    (...args: unknown[]): void => {
      told.push([
        name,
        ...args.map((arg) =>
          typeof arg === 'object' && arg !== null
            ? Object.fromEntries(Object.entries(arg).map(([key, value]) => [key, round(value)]))
            : round(arg),
        ),
      ]);
    };
  stop = followFingers(frame, () => ({
    moveBy: note('move'),
    zoomBy: note('zoom'),
    turnBy: note('turn'),
  }));
});
afterEach(() => {
  stop();
  frame.remove();
});

const finger = (
  type: string,
  id: number,
  x: number,
  y: number,
  more: PointerEventInit = {},
): PointerEvent => {
  const event = new PointerEvent(type, {
    pointerId: id,
    pointerType: 'touch',
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
    ...more,
  });
  frame.dispatchEvent(event);
  return event;
};

describe('one finger', () => {
  test('moves the picture by its way, in widths of the frame, and the page does not select or scroll', () => {
    const down = finger('pointerdown', 1, 100, 50);
    expect(down.defaultPrevented).toBe(true);
    finger('pointermove', 1, 120, 40);
    finger('pointermove', 1, 220, 40);
    expect(told).toEqual([
      ['move', 0.1, -0.05],
      ['move', 0.5, 0],
    ]);
  });
  test('after it is lifted, or taken away by the system, nothing follows', () => {
    finger('pointerdown', 1, 100, 50);
    finger('pointerup', 1, 100, 50);
    finger('pointermove', 1, 150, 50);
    finger('pointerdown', 2, 100, 50);
    finger('pointercancel', 2, 100, 50);
    finger('pointermove', 2, 150, 50);
    // A pointer that never went down, as a mouse that only passes
    finger('pointermove', 3, 150, 50);
    expect(told).toEqual([]);
  });
  test('only the main button of a mouse takes hold', () => {
    finger('pointerdown', 1, 100, 50, { pointerType: 'mouse', button: 2 });
    finger('pointermove', 1, 150, 50, { pointerType: 'mouse' });
    expect(told).toEqual([]);
    finger('pointerdown', 1, 100, 50, { pointerType: 'mouse', button: 0 });
    finger('pointermove', 1, 150, 50, { pointerType: 'mouse' });
    expect(told).toEqual([['move', 0.25, 0]]);
  });
});

describe('two fingers', () => {
  test('that spread make it larger around the point between them', () => {
    finger('pointerdown', 1, 90, 70);
    finger('pointerdown', 2, 130, 70);
    finger('pointermove', 2, 170, 70);
    // The middle went from 110 to 130: the picture goes along, and grows around 130, 70: the middle of the frame is at 110, 70
    expect(told).toEqual([
      ['move', 0.1, 0],
      ['zoom', 2, { x: 0.1, y: 0 }],
    ]);
  });
  test('turn it only once the turn is clear, and then by every bit that follows', () => {
    finger('pointerdown', 1, 110, 70);
    finger('pointerdown', 2, 210, 70);
    // 5.7 degrees: what happens to everybody who spreads two fingers
    finger('pointermove', 2, 210, 80);
    expect(told.filter(([name]) => name === 'turn')).toEqual([]);
    // Up to 45 degrees: now it is meant, and the next bit turns
    finger('pointermove', 2, 210, 170);
    finger('pointermove', 2, 110, 170);
    const turns = told.filter(([name]) => name === 'turn');
    expect(turns).toEqual([['turn', 45, { x: 0, y: 0.25 }]]);
  });
  test('when one is lifted, the other goes on moving, and a new pair starts to count its turn again', () => {
    finger('pointerdown', 1, 110, 70);
    finger('pointerdown', 2, 210, 70);
    finger('pointermove', 2, 210, 170);
    finger('pointerup', 2, 210, 170);
    told.length = 0;
    finger('pointermove', 1, 130, 70);
    expect(told).toEqual([['move', 0.1, 0]]);
    finger('pointerdown', 2, 230, 70);
    finger('pointermove', 2, 230, 75);
    expect(told.filter(([name]) => name === 'turn')).toEqual([]);
  });
});

/** happy-dom's wheel event keeps the turn of the wheel, and drops where the pointer is and the keys. */
const wheel = (init: WheelEventInit): WheelEvent => {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  const { clientX = 110, clientY = 70, ctrlKey = false } = init;
  Object.entries({ clientX, clientY, ctrlKey }).forEach(([name, value]) => {
    Object.defineProperty(event, name, { value });
  });
  frame.dispatchEvent(event);
  return event;
};

describe('the wheel', () => {
  test('makes it larger around the pointer, and the page does not scroll', () => {
    expect(wheel({ deltaY: -100, clientX: 210, clientY: 20 }).defaultPrevented).toBe(true);
    wheel({ deltaY: 100 });
    expect(told).toEqual([
      ['zoom', 1.162, { x: 0.5, y: -0.25 }],
      ['zoom', 0.861, { x: 0, y: 0 }],
    ]);
  });
  test('counts lines as more than pixels, and a pinch on a touchpad as more again', () => {
    wheel({ deltaY: -3, deltaMode: 1 });
    wheel({ deltaY: -10, ctrlKey: true });
    expect(told.map(([, times]) => times)).toEqual([1.162, 1.105]);
  });
  test('after the part is gone, nothing listens', () => {
    stop();
    wheel({ deltaY: -100 });
    finger('pointerdown', 1, 100, 50);
    finger('pointermove', 1, 150, 50);
    expect(told).toEqual([]);
  });
});

describe('a frame that is not laid out', () => {
  test('counts as one pixel wide, so that nothing is divided by 0', () => {
    frame.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    finger('pointerdown', 1, 0, 0);
    finger('pointermove', 1, 2, 3);
    wheel({ deltaY: -100, clientX: 4, clientY: 5 });
    expect(told).toEqual([
      ['move', 2, 3],
      ['zoom', 1.162, { x: 4, y: 5 }],
    ]);
  });
});

describe('files that are dropped or pasted', () => {
  const picture = new File(['x'], 'cat.png', { type: 'image/png' });
  const transfer = (files: File[], types = ['Files']) =>
    ({ types, files }) as unknown as DataTransfer;
  const drop = (
    dataTransfer: DataTransfer | null,
    target: Node = frame,
    related: Node | null = null,
  ) => ({
    preventDefault: mock(() => undefined),
    currentTarget: target,
    relatedTarget: related,
    dataTransfer,
  });
  const setup = (isOff = false) => {
    const take = mock<(file: File) => void>(() => undefined);
    const setIsOver = mock<(isOver: boolean) => void>(() => undefined);
    return { take, setIsOver, on: pickFiles({ take, isOff: () => isOff, setIsOver }) };
  };

  test('a file held over the part is shown, and dropped it is taken, instead of opened by the browser', () => {
    const { take, setIsOver, on } = setup();
    const over = drop(transfer([picture]));
    on.onDragOver(over);
    expect(over.preventDefault).toHaveBeenCalled();
    expect(setIsOver).toHaveBeenLastCalledWith(true);
    const dropped = drop(transfer([picture]));
    on.onDrop(dropped);
    expect(dropped.preventDefault).toHaveBeenCalled();
    expect(setIsOver).toHaveBeenLastCalledWith(false);
    expect(take).toHaveBeenCalledWith(picture);
  });
  test('text that is dragged is not a file, and leaving for a part inside is not leaving', () => {
    const { take, setIsOver, on } = setup();
    on.onDragOver(drop(transfer([], ['text/plain'])));
    on.onDrop(drop(transfer([], ['text/plain'])));
    on.onDrop(drop(null));
    const inside = document.createElement('span');
    frame.append(inside);
    on.onDragLeave(drop(null, frame, inside));
    expect(setIsOver).not.toHaveBeenCalled();
    on.onDragLeave(drop(null, frame, document.body));
    expect(setIsOver).toHaveBeenLastCalledWith(false);
    expect(take).not.toHaveBeenCalled();
  });
  test('a pasted picture is taken, pasted text is left to the field it was meant for', () => {
    const { take, on } = setup();
    const text = { preventDefault: mock(() => undefined), clipboardData: transfer([]) };
    on.onPaste(text);
    on.onPaste({ preventDefault: mock(() => undefined), clipboardData: null });
    expect(text.preventDefault).not.toHaveBeenCalled();
    const pasted = { preventDefault: mock(() => undefined), clipboardData: transfer([picture]) };
    on.onPaste(pasted);
    expect(pasted.preventDefault).toHaveBeenCalled();
    expect(take).toHaveBeenCalledWith(picture);
  });
  test('while the part is off, nothing is shown and nothing is taken', () => {
    const { take, setIsOver, on } = setup(true);
    on.onDragOver(drop(transfer([picture])));
    on.onDrop(drop(transfer([picture])));
    on.onPaste({ preventDefault: mock(() => undefined), clipboardData: transfer([picture]) });
    expect(setIsOver).not.toHaveBeenCalledWith(true);
    expect(take).not.toHaveBeenCalled();
  });
});
