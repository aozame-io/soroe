/** A drawer at the bottom: pulled down by its handle, and kept above the keyboard on the screen. */
import { afterEach, describe, expect, test } from 'bun:test';

import type { DragEnd, DragMove } from '../../../packages/ui/jsx/lib/drag';
import { flush, setupDom } from '../../dom';
import { clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { followPointer } = await import('../../../packages/ui/jsx/lib/drag');
const { aboveKeyboard, closesAt, keyboardHeight } =
  await import('../../../packages/ui/jsx/lib/sheet');

afterEach(clear);

type At = { x?: number; y?: number; t?: number; id?: number; button?: number };

/** happy-dom's PointerEvent keeps neither the place nor the time it is given: they are set here. */
function pointer(el: Element, type: string, at: At = {}): void {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { clientX: at.x ?? 0, clientY: at.y ?? 0, pointerId: at.id ?? 1 });
  Object.defineProperty(event, 'button', { value: at.button ?? 0 });
  Object.defineProperty(event, 'timeStamp', { value: at.t ?? 0 });
  el.dispatchEvent(event);
}

describe('following a pointer', () => {
  const start = () => {
    const el = document.createElement('div');
    const moves: DragMove[] = [];
    const ends: DragEnd[] = [];
    const stop = followPointer(el, {
      onMove: (move) => {
        moves.push(move);
      },
      onEnd: (end) => {
        ends.push(end);
      },
    });
    return { el, moves, ends, stop };
  };

  test('the moves are told from where it went down, and the end with its speed', () => {
    const { el, moves, ends } = start();
    pointer(el, 'pointerdown', { x: 10, y: 10, t: 0 });
    pointer(el, 'pointermove', { x: 10, y: 40, t: 50 });
    expect(moves).toEqual([{ dx: 0, dy: 30 }]);
    pointer(el, 'pointerup', { x: 20, y: 60, t: 100 });
    expect(ends).toEqual([{ dx: 10, dy: 50, vx: 0.1, vy: 0.5, cancelled: false }]);
  });

  test('the speed is that of the last moves: a pull that stops before it is let go has none', () => {
    const { el, ends } = start();
    pointer(el, 'pointerdown', { y: 0, t: 0 });
    pointer(el, 'pointermove', { y: 200, t: 50 });
    pointer(el, 'pointermove', { y: 200, t: 400 });
    pointer(el, 'pointerup', { y: 200, t: 450 });
    expect(ends[0]).toMatchObject({ dy: 200, vy: 0 });
  });

  test('a lift without a move has no speed', () => {
    const { el, ends } = start();
    pointer(el, 'pointerdown', { t: 5 });
    pointer(el, 'pointerup', { t: 5 });
    expect(ends[0]).toMatchObject({ vx: 0, vy: 0 });
  });

  test('a second finger, another mouse button and a refused start are left alone', () => {
    const { el, moves, ends } = start();
    pointer(el, 'pointermove', { y: 5 });
    pointer(el, 'pointerup');
    pointer(el, 'pointerdown', { button: 2 });
    pointer(el, 'pointermove', { y: 5 });
    pointer(el, 'pointerdown', { id: 1 });
    pointer(el, 'pointerdown', { id: 2 });
    pointer(el, 'pointermove', { id: 2, y: 9 });
    pointer(el, 'pointerup', { id: 2 });
    expect([moves.length, ends.length]).toEqual([0, 0]);

    const other = document.createElement('div');
    let moved = 0;
    followPointer(other, {
      onStart: () => false,
      onMove: () => {
        moved += 1;
      },
      onEnd: () => undefined,
    });
    pointer(other, 'pointerdown');
    pointer(other, 'pointermove', { y: 9 });
    expect(moved).toBe(0);
  });

  test('the browser taking the pointer away is told, and stopping stops', () => {
    const { el, moves, ends, stop } = start();
    pointer(el, 'pointerdown');
    pointer(el, 'pointercancel', { y: 300 });
    expect(ends[0]).toMatchObject({ cancelled: true });
    stop();
    pointer(el, 'pointerdown');
    pointer(el, 'pointermove', { y: 9 });
    expect(moves).toEqual([]);
  });
});

describe('a drawer at the bottom', () => {
  let closed = 0;
  const sheet = (): { dialog: HTMLDialogElement; handle: HTMLElement } => {
    closed = 0;
    draw(ui.Drawer, { id: 's', title: 'Sort', side: 'bottom' as const, children: 'x' });
    const dialog = one('dialog') as HTMLDialogElement;
    Object.assign(dialog, {
      getBoundingClientRect: () => ({ height: 200 }),
      close: () => {
        closed += 1;
      },
    });
    return { dialog, handle: one('[aria-hidden="true"]') };
  };

  test('only it has a handle, and the close button stays', async () => {
    draw(ui.Drawer, { id: 's', title: 'Sort', children: 'x' });
    expect(document.querySelector('dialog > [aria-hidden="true"]')).toBeNull();
    const { dialog } = sheet();
    await flush();
    expect(dialog.classList.contains('is-bottom')).toBe(true);
    expect(one('button').getAttribute('commandfor')).toBe('s');
  });

  test('it follows the finger down, never up, and goes back when let go early', async () => {
    const { dialog, handle } = sheet();
    await flush(60);
    pointer(handle, 'pointerdown', { y: 100 });
    pointer(handle, 'pointermove', { y: 130, t: 300 });
    expect(dialog.style.translate).toBe('0 30px');
    pointer(handle, 'pointermove', { y: 60, t: 600 });
    expect(dialog.style.translate).toBe('0 0px');
    pointer(handle, 'pointermove', { y: 130, t: 900 });
    pointer(handle, 'pointerup', { y: 130, t: 1200 });
    expect(dialog.style.translate).toBe('');
    expect(closed).toBe(0);
  });

  test('pulled far it closes, and a pull the browser took away does not', async () => {
    const { dialog, handle } = sheet();
    await flush(60);
    pointer(handle, 'pointerdown', { y: 100 });
    pointer(handle, 'pointermove', { y: 190, t: 300 });
    pointer(handle, 'pointercancel', { y: 190, t: 600 });
    expect(closed).toBe(0);
    pointer(handle, 'pointerdown', { y: 100 });
    pointer(handle, 'pointermove', { y: 190, t: 300 });
    pointer(handle, 'pointerup', { y: 190, t: 600 });
    expect(closed).toBe(1);
    expect(dialog.style.translate).toBe('');
  });

  test('a short flick down closes it too', () => {
    expect(closesAt(20, 0.8, 200)).toBe(true);
    expect(closesAt(20, 0.2, 200)).toBe(false);
    expect(closesAt(-20, 0.8, 200)).toBe(false);
  });
});

describe('the keyboard on the screen', () => {
  test('what it covers is what the visible part leaves of the window', () => {
    expect(keyboardHeight(800, { height: 500, offsetTop: 0, scale: 1 })).toBe(300);
    expect(keyboardHeight(800, { height: 500, offsetTop: 40, scale: 1 })).toBe(260);
    expect(keyboardHeight(800, { height: 820, offsetTop: 0, scale: 1 })).toBe(0);
  });

  test('a page zoomed with two fingers shows less of itself, and that is no keyboard', () => {
    expect(keyboardHeight(800, { height: 400, offsetTop: 0, scale: 2 })).toBe(0);
    expect(keyboardHeight(800, { height: 400, offsetTop: 200, scale: 2 })).toBe(0);
    expect(keyboardHeight(800, { height: 727, offsetTop: 0, scale: 1.1 })).toBe(0);
  });

  test('the sheet is told when it shows and goes, until it is taken away', () => {
    const visual = Object.assign(new EventTarget(), { height: 768, offsetTop: 0, scale: 1 });
    Object.defineProperty(globalThis, 'visualViewport', { value: visual, configurable: true });
    const dialog = document.createElement('dialog');
    const stop = aboveKeyboard(dialog);
    expect(dialog.style.getPropertyValue('--keyboard')).toBe('0px');
    visual.height = 468;
    visual.dispatchEvent(new Event('resize'));
    expect(dialog.style.getPropertyValue('--keyboard')).toBe('300px');
    Object.assign(visual, { height: 384, scale: 2 });
    visual.dispatchEvent(new Event('resize'));
    expect(dialog.style.getPropertyValue('--keyboard')).toBe('0px');
    Object.assign(visual, { height: 468, scale: 1 });
    visual.dispatchEvent(new Event('resize'));
    stop();
    visual.height = 768;
    visual.dispatchEvent(new Event('resize'));
    expect(dialog.style.getPropertyValue('--keyboard')).toBe('300px');
  });

  test('a browser without it changes nothing', () => {
    Object.defineProperty(globalThis, 'visualViewport', { value: null, configurable: true });
    const dialog = document.createElement('dialog');
    aboveKeyboard(dialog)();
    expect(dialog.style.getPropertyValue('--keyboard')).toBe('');
  });
});
